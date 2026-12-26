// The two historical readings are assumptions for future slots, not a forecast.
// Each class uses one lab for an hour. Solar offsets only the first slot.
export function labLoad(before,after,count,cloud){
 if(![before,after].every(n=>Number.isFinite(n)&&n>=0)||![0,1,2].includes(count)||typeof cloud!=='boolean')throw RangeError('Invalid lab plan');
 const sun=cloud?10:50,first=Math.max(0,after+30*count-sun),second=before+30*(2-count);
 const peak=Math.max(first,second),over=peak-150;
 return {count,sun,first,second,peak,over};
}

// ED3 enumerates the feasible schedules, minimising the peak, then the wait.
export function labOptions(data,cloud){
 if(data.route!=='R15'||data.values.length!==2)throw Error('ENERGY_PAIR_REQUIRED');
 const [before,after]=data.values;
 const options=[2,1,0].map(count=>labLoad(before,after,count,cloud));
 const best=options.filter(p=>p.over<=0).sort((a,b)=>a.peak-b.peak||b.count-a.count)[0]??null;
 return {options,best};
}
