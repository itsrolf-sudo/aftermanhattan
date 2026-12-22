// Offline indirect occlusion and fixture visibility. See bake-courtyard.mjs.
#include "apertures.h"
namespace {
struct Bulb {V p;float flux,range;};
// Cosine-weighted spiral. Its phase is fixed across welds and UV seams.
float shade(const Tree &tree,V p,V n,int samples,float phase,float reach){
    V t=unit(cross(n,std::abs(n.x)<.75f?V{1,0,0}:V{0,1,0})),b=cross(n,t);
    float sum=0;
    for(int i=0;i<samples;++i){
        float r=(i+.5f)/samples,a=phase+i*2.39996323f;
        V d=(t*cosf(a)+b*sinf(a))*sqrtf(r)+n*sqrtf(1-r);
        float h=tree.cast<false>(p,d,reach).t;
        float f=1-h/reach;
        // Estimate a second, tight contact kernel from the same hit.
        // Thin feet, tray lips and shelf edges need stronger grounding
        // than a broad wall at the same angle. Keep distant fill soft.
        float close=std::max(0.f,1-h/.119f);
        sum+=.93f*f*f+.34f*close*close;
    }
    return sum/samples;
}
struct RGB {uint8_t r,g,b;};
uint8_t byte(float f){return uint8_t(.5f+255*sat(f));}
RGB tile(const Tree& tree, const vector<Bulb>& lights,int index){
    int x=index%512,y=index/512,room=x/256+2*(y/256);
    float u=((x%256)+.5f)/256,v=((y%256)+.5f)/256;
    // First four elevations of Orchard House, then three storefronts
    // and the pier where the player arrives. X and Z increase with UV.
    bool house=room<4,pier=room==7;
    float bay=room==4?-6:room==5?-18:-56;
    float bank=room==4?-1:1;
    V p=house?V{17*u-8.5f,1.65f+3.95f*room,19+13*v}:
        pier?V{10*u-10,1,-2+10*v}:V{bank*(10+11*u),1,bay+12*v-6};
    p.y+=pier?.045f:.021f;
    float phase=(index*2654435761u>>16)*.00009587f;
    float ambient=shade(tree,p,{0,1,0},draft?6:48,phase,1.12f);
    float window=0,bulb=0;
    if(!pier){
        int n=draft?4:24;
        for(int j=0;j<n;j++){
            float a=(j+.5f)/n,b=fmodf(j*.618f+phase*.15915f,1.f);
            // Sample the aperture from inside, ending just outside the
            // glazing. Occluders outside are covered by live lighting.
            V dest=house?V{(p.x<0?-8.55f:8.55f),p.y+.76f+2.83f*b,19.4f+12.1f*a}:
                         V{bank*9.95f,1.9f+1.61f*b,bay-5.5f+11*a};
            if(house&&j%2)dest={14*a-7,dest.y,p.z<25.5?19.26f:31.74f};
            V delta=dest-p;
            float d=mag(delta);
            if(tree.cast<true>(p,unit(delta),d).index<0)
                window+=delta.y/(d*(1+.079f*d*d));
        }
        window/=n;
        for(auto l:lights){
            V dir=l.p-p;
            float d=mag(dir);
            if(dir.y<.09f||dir.y>3.91f||d>=l.range)continue;
            float count=0;
            for(int j=0;j<5;++j){
                float a=j*2.4f+phase;
                V v=dir+V{.135f*cosf(a),-.033f,.135f*sinf(a)};
                if(tree.cast<true>(p,unit(v),mag(v)-.16f).index<0)count++;
            }
            bulb+=count*.2f*l.flux*dir.y/(d*(1+d*d))*(1-d*d/(l.range*l.range));
        }
    }
    return {byte(ambient),byte(sqrtf(window)),byte(sqrtf(bulb/(1+bulb)))};
}
}
int main(int argc,char** argv){
    if(argc!=4)return 1;
    std::ifstream in(argv[1],std::ios::binary);
    uint32_t nt,nv,nl;
    in.read((char*)&nt,4);in.read((char*)&nv,4);in.read((char*)&nl,4);
    if(!in||nt<1||nt>5000000||nv>6000000||nl>2000)return 2;
    vector<Tri> tris(nt);vector<Receiver> verts(nv);vector<Bulb> lights(nl);
    in.read((char*)tris.data(),nt*sizeof(Tri));in.read((char*)verts.data(),nv*sizeof(Receiver));
    in.read((char*)lights.data(),nl*sizeof(Bulb));
    if(!in)return 3;
    Tree tree(std::move(tris));
    std::ofstream out(argv[2],std::ios::binary);
    vector<uint8_t> occlusion(nv);
    parallel(nv,[&](int i){
        auto v=verts[i];V n=unit(v.n);
        float a=shade(tree,v.p+n*.005f,n,draft?5:28,0,.68f);
        occlusion[i]=uint8_t(.5f+15*sat(a*1.28f));
    });
    out.write((char*)occlusion.data(),nv);
    vector<RGB> floor(512*1024);
    parallel(int(floor.size()),[&](int i){floor[i]=tile(tree,lights,i);});
    out.write((char*)floor.data(),floor.size()*sizeof(RGB));
    apertures(tree,argv[3]);
    return !out;
}
