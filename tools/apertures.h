// Offline diffuse daylight. A uniform sphere estimates the fraction of
// visible windows at each district probe, including occlusion by the actual
// furniture, reveals, stairs and shelving. A cosine sample of the first
// opaque hit carries a soft secondary return into otherwise blind corners.
// This is a unit sky response. Sun, weather and powered light remain live.
#pragma once
#include "light-tree.h"
namespace {
constexpr int wide=120,deep=348,high=60,layer=wide*deep;
struct Bay { V lo,hi; bool house; };
bool bayAt(V p,Bay& b){
    if(p.z>19&&p.z<32&&std::abs(p.x)<8.7f&&p.y>=1.6f&&p.y<17.4f){
        b={{-8.72f,1.62f,19},{8.72f,17.36f,32},true};
        return true;
    }
    if(std::abs(p.x)<10||std::abs(p.x)>21||p.y<1||p.y>4.8f)return false;
    bool east=p.x>0;
    int bay=int(floorf((12-p.z)/12));
    const bool cafe=east&&std::abs(p.z+56)<6;
    if(!cafe&&(bay<0||bay>3))return false;
    float z=cafe?-56:6-12*bay;
    bool display=bay==0||(east&&bay==3);
    if(!cafe&&!display&&bay!=2&&(bay!=1||east))return false;
    if(display&&std::abs(p.x)>13)return false;
    b={{east?9.94f:-21.f,1,z-5.97f},{east?21.f:-9.94f,4.8f,z+5.97f},false};
    return true;
}
float exitAt(float p,float v,float a,float b){
    if(std::abs(v)<1.e-6f)return 1000;
    return ((v>0?b:a)-p)/v;
}
float windowRay(const Tree& tree,const Bay& b,V p,V d,V scatter){
    V q=b.lo,h=b.hi;
    float x=exitAt(p.x,d.x,q.x,h.x),z=exitAt(p.z,d.z,q.z,h.z);
    float y=exitAt(p.y,d.y,q.y,h.y),edge=min(x,z);
    Hit hit=tree.cast<false>(p,d,min(edge,y));
    if(hit.index<0){
        if(y<edge||(!b.house&&(x>z||p.x*d.x>=0)))return 0;
        return .69f+.31f*d.y;
    }
    const auto& t=tree.tris[hit.index];
    V n=unit(cross(t.u,t.v));
    if(dot(n,d)>0)n=n*(-1);
    V u=unit(cross(n,std::abs(n.x)<.75f?V{1,0,0}:V{0,1,0}));
    V ray=u*scatter.x+cross(n,u)*scatter.y+n*scatter.z;
    V r=p+d*hit.t+n*.001f;
    x=exitAt(r.x,ray.x,q.x,h.x);z=exitAt(r.z,ray.z,q.z,h.z);
    y=exitAt(r.y,ray.y,q.y,h.y);
    if(y<min(x,z)||(!b.house&&(x>z||r.x*ray.x>=0)))return 0;
    // Dusty ceilings retain more light than the walked finish.
    float albedo=n.y<-.75f?.48f:n.y>.75f?.21f:.29f;
    return tree.cast<true>(r,ray,min(x,z)).index<0?albedo*(.69f+.31f*ray.y):0;
}
void apertures(const Tree& tree,const char* file){
    const int count=draft?28:160;
    vector<V> rays(count),bounce(count);
    for(int i=0;i<count;i++){
        float y=(2*i+1.f)/count-1,angle=i*2.39996323f,r=sqrtf(1-y*y);
        rays[i]={r*cosf(angle),y,r*sinf(angle)};
        float s=fmodf((i+.5f)*.41421356f,1.f),phi=i*1.75488f;
        bounce[i]={sqrtf(s)*cosf(phi),sqrtf(s)*sinf(phi),sqrtf(1-s)};
    }
    vector<uint8_t> field(layer*high,255);
    parallel(int(field.size()),[&](int i){
        V p={(i%wide+.5f)*.4f-24,(i/layer+.5f)*.4f,(i/wide%deep+.5f)*.4f-102};
        Bay b;
        if(!bayAt(p,b))return;
        // Keep the first row on the occupied side of a floor plane.
        p.y=max(b.lo.y+.065f,p.y);
        float sum=0;
        for(int j=0;j<count;j++)sum+=windowRay(tree,b,p,rays[j],bounce[j]);
        field[i]=uint8_t(143+std::round(111*sat(sqrtf(4.1f*sum/count))));
    });
    std::ofstream out(file,std::ios::binary);
    out.write((const char*)field.data(),field.size());
    if(!out)throw std::runtime_error("Daylight field write failed");
}
}
