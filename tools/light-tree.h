#pragma once
// Shared offline ray queries for the district and apartment bakes.
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <thread>
#include <vector>

namespace {
using std::min;
using std::max;
using std::vector;
constexpr float pi=3.141592654f;
const bool draft=std::getenv("FLAT_FAST")&&std::atoi(std::getenv("FLAT_FAST"))!=0;

struct V {
    float x=0,y=0,z=0;
    float axis(int a) const {return a==0?x:a==1?y:z;}
    V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
    V operator*(float b) const {return {x*b,y*b,z*b};}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float mag(V a){return std::sqrt(dot(a,a));}
V unit(V a){return a*(1.f/max(1.e-10f,mag(a)));}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float sat(float x){return std::clamp(x,0.f,1.f);}
struct Tri {V a,u,v;}; // after loading, u and v are offsets from a
struct Receiver {V p,n;};
static_assert(sizeof(Tri)==36&&sizeof(Receiver)==24&&sizeof(V)==12);
struct Box {
    V lo{1e10f,1e10f,1e10f},hi{-1e10f,-1e10f,-1e10f};
    void add(V a){
        lo={min(lo.x,a.x),min(lo.y,a.y),min(lo.z,a.z)};
        hi={max(hi.x,a.x),max(hi.y,a.y),max(hi.z,a.z)};
    }
    void join(const Box& b){add(b.lo);add(b.hi);}
    float cost()const{V d=hi-lo;return d.x*d.y+d.y*d.z+d.z*d.x;}
};
struct Node {
    Box box;
    int first=0,count=0; // if count==0, first and first+1 are children
};
struct Hit {int index;float t,u,v;};
struct Ray {
    V p,d,inv;
    Ray(V x,V y):p(x),d(y){
        auto safe=[](float a){return std::abs(a)>1.e-10f?1.f/a:1.e10f;};
        inv={safe(y.x),safe(y.y),safe(y.z)};
    }
    float enter(const Box& b,float end)const{
        const V a=b.lo-p,c=b.hi-p;
        const float x=a.x*inv.x,y=a.y*inv.y,z=a.z*inv.z;
        const float i=c.x*inv.x,j=c.y*inv.y,k=c.z*inv.z;
        const float near=max(max(0.f,min(x,i)),max(min(y,j),min(z,k)));
        const float far=min(min(end,max(x,i)),min(max(y,j),max(z,k)));
        return near<=far?near:1.e10f;
    }
};
struct Tree {
    vector<Tri> tris;
    vector<Node> nodes;
    explicit Tree(vector<Tri> input):tris(std::move(input)){
        for(auto& t:tris){t.u=t.u-t.a;t.v=t.v-t.a;}
        nodes.reserve(tris.size()*2);
        nodes.emplace_back();
        build(0,0,int(tris.size()),0);
    }
    void build(int node,int start,int end,int depth){
        // Surface-area splitting separates thin walls from their fittings.
        constexpr int bins=12;
        Box area,centres;
        auto centre=[](const Tri& t){return t.a+(t.u+t.v)*(1.f/3);};
        auto insert=[](Box& b,const Tri& t){
            b.add(t.a);b.add(t.a+t.u);b.add(t.a+t.v);
        };
        for(int i=start;i<end;i++){
            insert(area,tris[i]);centres.add(centre(tris[i]));
        }
        nodes[node]={area,start,end-start};
        if(end-start<=4||depth==56)return;
        int axis=-1;
        float best=area.cost()*(end-start-.5f),position=0;
        for(int dim=0;dim<3;dim++){
            const float x=centres.lo.axis(dim),w=centres.hi.axis(dim)-x;
            if(w<.00001f)continue;
            Box boxes[bins],left,right;
            int size[bins]={},n=0;
            float before[bins]={};
            for(int i=start;i<end;i++){
                int b=std::clamp(int((centre(tris[i]).axis(dim)-x)*bins/w),0,bins-1);
                ++size[b];insert(boxes[b],tris[i]);
            }
            for(int j=0;j<bins-1;j++){
                if(size[j])left.join(boxes[j]);
                n+=size[j];
                if(n)before[j+1]=n*left.cost();
            }
            n=0;
            for(int j=bins-1;j>=1;j--){
                if(size[j])right.join(boxes[j]);
                n+=size[j];
                if(n&&n<end-start&&before[j]+n*right.cost()<best){
                    best=before[j]+n*right.cost();position=x+j*w/bins;axis=dim;
                }
            }
        }
        if(axis<0)return;
        int mid=std::partition(tris.begin()+start,tris.begin()+end,
            [&](const Tri& t){return centre(t).axis(axis)<position;})-tris.begin();
        if(mid<=start||mid>=end)return;
        int child=int(nodes.size());
        nodes[node].first=child;nodes[node].count=0;
        nodes.resize(child+2);
        build(child,start,mid,depth+1);build(child+1,mid,end,depth+1);
    }

    template<bool shadow> Hit cast(V p,V d,float end)const{
        Ray ray(p,d);
        Hit result{-1,end,0,0};
        int ids[64],size=0;float lower[64];
        int id=0;
        for(;;){
            const Node& b=nodes[id];
            if(!b.count){
                const int a=b.first;
                const float x=ray.enter(nodes[a].box,result.t),y=ray.enter(nodes[a+1].box,result.t);
                if(min(x,y)<result.t){
                    if(max(x,y)<result.t){ids[size]=a+(x<=y);lower[size++]=max(x,y);}
                    id=a+(y<x);continue;
                }
            }else for(int i=b.first;i<b.first+b.count;i++){
                const auto& t=tris[i];
                V h=cross(d,t.v),delta=p-t.a;
                float det=dot(t.u,h);
                if(std::abs(det)<1.e-10f)continue;
                float inv=1.f/det,u=dot(delta,h)*inv;
                if(u<0||u>1.f)continue;
                V q=cross(delta,t.u);
                float v=dot(d,q)*inv;
                if(v<0||u+v>1.f)continue;
                float distance=dot(t.v,q)*inv;
                if(distance>.00012f&&distance<result.t){
                    result={i,distance,u,v};
                    if(shadow)return result;
                }
            }
            while(size&&lower[size-1]>=result.t)--size;
            if(!size)return result;
            id=ids[--size];
        }
    }
};

template<typename Fn> void parallel(int count,Fn work){
    std::atomic<int> index{0};
    const char* value=std::getenv("FLAT_THREADS");
    const int n=value?std::clamp(std::atoi(value),1,32):4;
    vector<std::thread> pool;
    for(int t=0;t<n;t++)pool.emplace_back([&]{
        for(int i=index.fetch_add(128);i<count;i=index.fetch_add(128))
            for(int j=i;j<min(i+128,count);j++)work(j);
    });
    for(auto& t:pool)t.join();
}

} // namespace
