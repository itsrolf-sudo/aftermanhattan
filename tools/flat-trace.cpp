// Offline irradiance for the tenement, in apartment-local metres.
// g++ -std=c++17 -O3 -march=native -pthread tools/flat-trace.cpp -o /tmp/flat-trace
// /tmp/flat-trace input.bin result.bin  (FLAT_FAST=1 for a draft)
// Two little-endian uint32 counts, then 3 points per triangle and a
// position and normal per receiver. Output triples are linear fixture
// irradiance, daylight irradiance and ambient visibility. No display gamma.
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

// Emitter shape, flux and spread. The under-cabinet strip, hood and cage
// emit downwards. Fabric reading shades also send light up the wall.
enum Kind {Pendant,Reading,Strip,Pane};
struct Light {
    V centre;
    float power,soft,width,height;
    Kind kind;
};
constexpr Light lights[]={
    {{-1.348f,3.353f,-7.683f},9.4f,.47f,.954f,.232f,Pendant},
    {{4.538f,2.524f,-4.683f},10.3f,.62f,.478f,.32f,Reading},
    {{2.495f,1.885f,-10.184f},4.35f,.40f,.406f,.24f,Reading},
    {{-4.676f,3.72f,-2.318f},6.f,.46f,.32f,.32f,Pendant},
    {{-4.676f,3.72f,-7.359f},6.f,.46f,.32f,.32f,Pendant},
    {{-2.65f,2.824f,-10.107f},2.27f,.21f,.766f,.078f,Strip},
    {{-1.367f,2.942f,-10.327f},1.49f,.29f,1.285f,.07f,Strip},
    {{-1.826f,2.925f,-.246f},7.8f,1.25f,1.284f,1.702f,Pane},
    {{1.165f,2.925f,-.246f},7.8f,1.25f,1.284f,1.702f,Pane},
    {{4.156f,2.925f,-.246f},7.8f,1.25f,1.284f,1.702f,Pane}
};
constexpr int sampleCount=64;
std::array<V,sampleCount> disk,hemisphere;
void directions(){
    // Nested low discrepancy sequence. Reusing the same emitter positions
    // on each surface keeps neighbouring chart borders and seams coherent.
    for(int i=0;i<sampleCount;i++){
        float u=0,v=0,base=.5f;
        for(int j=i+1;j;j/=2){u+=(j%2)*base;base*=.5f;}
        base=1.f/3;
        for(int j=i+1;j;j/=3){v+=(j%3)*base;base/=3;}
        disk[i]={u-.5f,v-.5f,std::sqrt(u)};
        float a=2*pi*v;
        hemisphere[i]={std::cos(a)*std::sqrt(u),std::sin(a)*std::sqrt(u),std::sqrt(1-u)};
    }
}

// Diffuse irradiance at a point, split by power source. Shape visibility
// is evaluated over each emitting surface with a soft, finite near field.
V illuminate(const Tree& scene,V p,V n,int taps){
    V light;
    for(const auto& l:lights){
        V delta=l.centre-p;
        const float r2=dot(delta,delta);
        if(r2>121||dot(n,delta)<-.54f*(l.width+l.height))continue;
        const float r=std::sqrt(r2+.0001f);
        const V dir=delta*(1.f/r);
        const float elevation=dir.y;
        const bool sky=l.kind==Pane;
        float flux=l.power/(l.soft+r2);
        if(sky){
            if(delta.z<=0)continue;
            flux*=sat((delta.z+.35f)/(r+.28f));
        }else if(l.kind==Reading){
            flux*=.49f+.51f*std::abs(elevation);
        }else if(l.kind==Strip){
            if(elevation<=0)continue;
            flux*=.16f+.84f*elevation;
        }else flux*=.27f+.73f*sat(elevation);
        if(flux<.006f)continue;
        int count=flux<.08f?max(3,taps/4):flux<.25f?max(4,taps/2):taps;
        V side=l.kind==Reading?unit(V{-delta.z,0,delta.x}):V{1,0,0};
        V up=(sky||l.kind==Reading)?V{0,1,0}:V{0,0,1};
        float energy=0;
        for(int j=0;j<count;j++){
            V s=disk[j];
            V d=delta+side*(s.x*l.width)+up*(s.y*l.height);
            float cosine=dot(d,n);
            if(cosine<=0)continue;
            float length=mag(d);
            // Ignore only the lamp's own socket, never a nearby book
            // or shade stand between the receiver and the fixture.
            const float end=length-(l.kind==Reading?.063f:.004f);
            V to=d*(1.f/max(length,.0001f));
            if(end<=0||scene.cast<true>(p,to,end).index<0)energy+=cosine/max(.09f,length);
        }
        float contribution=energy*flux/count;
        if(sky)light.y+=contribution;
        else light.x+=contribution;
    }
    return light;
}

// Primary illumination changes slowly after a diffuse bounce. Bake it
// once on a coarse triangular lattice and interpolate at hemisphere hits.
// The square cache is populated only on its valid triangular half.
struct Chart {int first,stride;};
struct Bounce {
    vector<Chart> charts;
    vector<V> cache;
    explicit Bounce(const Tree& scene){
        int count=0;
        for(const Tri& t:scene.tris){
            float span=max({mag(t.u),mag(t.v),mag(t.u-t.v)});
            int stride=span<.55f?1:min(36,int(span*(draft?1.3f:2.35f))+2);
            charts.push_back({count,stride});
            count+=stride*stride;
        }
        cache.resize(count);
        parallel(int(charts.size()),[&](int id){
            auto [offset,size]=charts[id];
            const Tri& t=scene.tris[id];
            V n=unit(cross(t.u,t.v));
            // Whitewash returns more energy than old floors and joinery.
            float reflectance=n.y<-.94f?.48f:n.y>.94f?.26f:.36f;
            for(int j=0;j<size;j++)for(int i=0;i<size-j;i++){
                float u=(i+.045f)/(size-1+.135f),v=(j+.045f)/(size-1+.135f);
                V p=t.a+t.u*u+t.v*v+n*.0012f;
                V incident=illuminate(scene,p,n,draft?3:8);
                cache[offset+j*size+i]=V{min(4.8f,incident.x),min(3.4f,incident.y),0}*reflectance;
            }
        });
    }
    V incoming(const Hit& h)const{
        auto [offset,s]=charts[h.index];
        if(s==1)return cache[offset];
        float u=h.u*(s-1),v=h.v*(s-1);
        int i=int(u),j=int(v);
        int k=offset+i+j*s;
        if(i+j>=s-1)return cache[k];
        u-=i;v-=j;
        if(u+v<=1||i+j==s-2)return cache[k]*(1-u-v)+cache[k+1]*u+cache[k+s]*v;
        return cache[k+1+s]*(u+v-1)+cache[k+1]*(1-v)+cache[k+s]*(1-u);
    }
};

V integrate(const Tree& scene,const Bounce& bounce,const Receiver& sample){
    V n=unit(sample.n);
    V p=sample.p+n*.0012f;
    V direct=illuminate(scene,p,n,draft?6:30);
    const V tangent=unit(cross(n,std::abs(n.y)>.9f?V{1,0,0}:V{0,1,0}));
    const V bitangent=cross(n,tangent);
    V incoming;
    int taps=draft?10:48;
    float occlusion=0;
    for(int j=0;j<taps;j++){
        auto v=hemisphere[j];
        V d=tangent*v.x+bitangent*v.y+n*v.z;
        Hit h=scene.cast<false>(p,d,16.f);
        if(h.index==-1)continue;
        float weight=max(0.f,1-h.t/1.16f);
        occlusion+=weight*weight;
        incoming=incoming+bounce.incoming(h);
    }
    const float ao=sat(1.f-occlusion/taps);
    incoming=incoming*(1.f/taps);
    // One resolved diffuse bounce plus the much softer remaining field.
    // Local sky and warm channels are separated all the way to the game.
    const float open=.14f+.86f*ao;
    const float warm=direct.x+incoming.x*(.64f+.4f*ao)+.218f*open;
    const float sky=direct.y+incoming.y*(.66f+.37f*ao)+.087f*open;
    return {warm,sky,ao};
}
} // namespace

int main(int argc,char** argv)try{
    if(argc!=3)throw std::runtime_error("Expected input.bin output.bin");
    auto start=std::chrono::steady_clock::now();
    std::ifstream input(argv[1],std::ios::binary);
    auto read=[&](void* address,size_t bytes){
        if(!input.read(static_cast<char*>(address),bytes))throw std::runtime_error("Incomplete receiver file");
    };
    uint32_t count[2];read(count,sizeof(count));
    if(!count[0]||count[0]>4000000||!count[1]||count[1]>16777216)throw std::runtime_error("Unexpected bake size");
    vector<Tri> data(count[0]);
    vector<Receiver> samples(count[1]);
    read(data.data(),sizeof(Tri)*data.size());
    read(samples.data(),sizeof(Receiver)*samples.size());
    directions();
    Tree tree(std::move(data));
    std::cerr<<tree.tris.size()<<" triangles, "<<tree.nodes.size()<<" nodes, "<<samples.size()<<" receivers\n";
    Bounce bounce(tree);
    vector<V> values(samples.size());
    parallel(int(samples.size()),[&](int i){
        values[i]=integrate(tree,bounce,samples[i]);
    });
    V average;
    for(auto v:values){
        if(!std::isfinite(v.x+v.y+v.z))throw std::runtime_error("Invalid radiance");
        average=average+v;
    }
    average=average*(1.f/values.size());
    std::ofstream output(argv[2],std::ios::binary);
    if(!output.write(reinterpret_cast<const char*>(values.data()),sizeof(V)*values.size())||!output.flush())
        throw std::runtime_error("Unable to write lightmap");
    std::cerr<<"Warm, daylight, visibility: "<<average.x<<" "<<average.y<<" "<<average.z
             <<" in "<<std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count()<<"s\n";
}catch(const std::exception& e){
    std::cerr<<e.what()<<"\n";return 1;
}
