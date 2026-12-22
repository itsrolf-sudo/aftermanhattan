// Match environment sweeps. These are eye coordinates. Zoom only changes
// the crop, not scene placement, focus, shading, exposure or weather.
module.exports=views=>{
  const shots=[]
  const look=(key,x,y,z,X,Y,Z,zoom=1.45)=>shots.push([key+'-4-2',x,y,z,
    Math.atan2(x-X,z-Z),Math.atan2(Y-y,Math.hypot(X-x,Z-z)),zoom])
  look('pastry',13.83,2.35,-55.9,14.76,2.29,-55.87,1.65)
  look('grounds',13.86,2.50,-57.62,14.79,2.35,-57.56,1.62)
  look('sandwich',-14.60,2.24,-3.59,-15.30,2.09,-3.66,1.52)
  look('heroes',14.38,2.26,-18.55,15.30,2.08,-18.55,1.62)
  look('supper',2.94,2.95,23.12,3.21,2.49,22.55,1.36)
  look('boards',6.96,3.13,22.06,7.97,2.81,22.13,1.51)
  look('water',7.25,2.99,23.19,7.98,2.66,23.34,1.28)
  look('galley',-13.64,16,-3.11,-14.42,15.58,-3.26,1.26)
  look('pie',-9.71,2.67,3.29,-10.25,2.10,3.23,1.72)
  look('slices',-9.68,2.55,2.12,-10.25,2.1,2.57,1.6)
  look('flour',-9.61,2.67,1.69,-10.27,2.22,1.48,1.33)
  look('crates',-14.3,2.61,-3.97,-15.63,1.87,-4.91,1.35)
  look('rolls',14.11,2.276,-56.23,14.78,2.145,-56.19,2.32)
  look('greens',14.65,2.25,-18.71,15.3,2.02,-18.63,1.52)
  look('pantry',7.13,3.49,22.14,8.16,3.55,22.67)
  look('fridge',-9.52,2.46,4.12,-10.3,2.33,3.85,1.56)
  look('cartons',-9.51,2.85,1.83,-10.3,2.26,1.91)
  look('checkout',-12.7,2.31,-4,-12.4,2.2,-2.74)
  look('shelf',-15.24,2.42,-5.9,-15.27,2.43,-6.88,1.69)
  look('pastrytop',14.04,2.49,-55.58,14.77,2.395,-55.55,2.16)
  look('fruit',-14.83,2.36,-4.63,-15.82,2,-4.97,1.79)
  look('supperclose',3.21,2.87,22.97,3.23,2.50,22.52,1.63)
  look('boardclose',7.26,3.10,22.14,7.88,2.63,22.12,1.73)
  look('case',-12.447,2.497,-5.436,-12.447,2.39,-6.738,1.7)
  look('growing',.47,19.24,23.82,-.94,19.07,24.38,1.68)
  look('vines',1.12,19.07,25.99,3.16,18.99,25.41,1.72)
  look('basil',.49,18.97,24.79,-.36,18.57,24.24,1.46)
  const all=[...shots,...views.filter(([key])=>/^(pizza|bodega|coffee|deli|drinks|counter|prep|lounge|garden|commons|workshop|kitchen|camp|cooler|night|flat|studio|radio|bedroom)-/.test(key))]
  return process.env.FOOD_FOCUS?all.filter(([key])=>process.env.FOOD_FOCUS.split(',').includes(key.split('-')[0])):all
}
