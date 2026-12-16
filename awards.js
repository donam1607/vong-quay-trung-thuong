// Hand-drawn award badges, sized for both stage and phone.
window.awardIcon = function awardIcon(place, index) {
  const palettes = [
    ['#fde3a7','#c27945','#f7ba7d','#994520'],
    ['#ffffff','#96adc4','#f0f9ff','#65728e'],
    ['#fff8b7','#ffbd25','#ffe874','#bc6100']
  ];
  const [a,b,c,d]=palettes[place===3?0:place===2?1:2];
  const metal='metal'+index;
  const shade='url(#'+metal+')';
  let shape;
  if(place===0) {
    shape='<path fill="'+shade+'" d="m4 13 12 8L24 6l8 15 12-8-5 24H9Z"/>'+
      '<path fill="'+d+'" d="m24 11 4 13-4 8-4-8Z" /><path fill="#ffe990" d="M9 39h30v4H9z"/>'+
      '<g fill="#fff298"><circle cx="4" cy="12" r="3"/><circle cx="44" cy="12" r="3"/><circle cx="24" cy="6" r="3"/></g>';
  } else if(place<=3) {
    shape='<path fill="#e31d24" stroke="#ffad5d" d="M13 25 7 44l8-4 5 6 4-18 5 18 5-6 7 4-6-19Z"/>'+
      '<circle cx="24" cy="19" r="17.7" fill="'+shade+'" stroke="'+a+'"/>'+
      '<circle cx="24" cy="19" r="13.6" fill="none" stroke="'+d+'" stroke-width="1.5"/>'+
      '<text x="24" y="26.3" font-size="20" font-weight="900" text-anchor="middle" fill="'+d+'">'+place+'</text>';
  } else {
    shape='<g stroke="'+shade+'" stroke-width="3.7"><path d="M24 17C3 14 11-7 24 15 37-7 45 14 24 17Z"/></g>'+
      '<path fill="#e33329" d="M7 22h34v21H7z"/><path fill="#ff5444" d="M4 15h40v10H4z"/>'+
      '<path fill="'+shade+'" d="M20 15h8v28h-8zM5 22h38v3H5Z"/><path fill="#af090b" opacity=".44" d="M7 25h34v3H7z"/>';
  }
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="'+metal+'" x2=".48" y2="1">'+
    [a,b,c,d].map((color,i)=>'<stop offset="'+[0,.36,.65,1][i]+'" stop-color="'+color+'"/>').join('')+
    '</linearGradient></defs>'+shape+'</svg>';
};
