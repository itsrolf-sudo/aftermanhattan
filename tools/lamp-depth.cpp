// g++ -O3 -std=c++17 -pthread tools/lamp-depth.cpp -o scratch/lamps
#include "light-tree.h"

struct Source {V p;float distance, start;};
int main(int argc, char** argv){
    if(argc!=3)return 1;
    std::ifstream in(argv[1],std::ios::binary);
    uint32_t meta[3];
    in.read((char*)meta,sizeof(meta));
    if(!in)return 2;
    const int count=meta[1],size=meta[2];
    vector<Tri> triangles(meta[0]);
    vector<Source> lamps(count);
    in.read((char*)triangles.data(),sizeof(Tri)*triangles.size());
    in.read((char*)lamps.data(),sizeof(Source)*lamps.size());
    if(!in)return 2;
    Tree tree(std::move(triangles));
    // Fold up-facing directions into the four corners, leaving floors
    // and horizontal rays in the centre of the octahedron.
    const int pixels=size*size;
    vector<unsigned char> depth(count*pixels);
    parallel(count*pixels,[&](int i){
        const Source s=lamps[i/pixels];
        float x=2.f*((i%size)+.5f)/size-1.f;
        float z=2.f*((i/size%size)+.5f)/size-1.f;
        float y=std::abs(x)+std::abs(z)-1.f;
        if(y>0){
            x-=std::copysign(y,x);
            z-=std::copysign(y,z);
        }
        const V d=unit({x,y,z});
        // Ignore the filament, cage and reflector lip inside the emitter.
        const Hit h=tree.cast<false>(s.p+d*s.start,d,s.distance-s.start);
        depth[i]=std::lround(255.f*sat((h.t+s.start)/s.distance));
    });
    std::ofstream out(argv[2],std::ios::binary);
    out.write((char*)depth.data(),depth.size());
    return out?0:3;
}
