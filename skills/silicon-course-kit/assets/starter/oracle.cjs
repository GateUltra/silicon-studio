// Replace this independent calibration table when authoring a new model.
const table={part0:[2,3],part1:[3,4],part2:[4,5],part3:[5,6],part4:[6,7]}
module.exports={expected:(id,v)=>v.A===table[id][0]&&v.B===table[id][1],key:[0,5,1,1,{A:2,B:3},[0,1]]}
