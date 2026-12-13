// A stack of machined plates, cropped at the right edge of the workout banner.
export function Plates() {
  return <svg className="absolute right-0 top-0 h-full w-[44%] pointer-events-none" aria-hidden="true" viewBox="0 0 180 200" preserveAspectRatio="xMaxYMid slice">
    <defs>
      <linearGradient id="rim" x2=".25" y2="1">
        <stop stopColor="#fafafa"/><stop offset=".14" stopColor="#555860"/><stop offset=".42" stopColor="#1b1c21"/><stop offset=".78" stopColor="#050506"/><stop offset="1" stopColor="#853915"/>
      </linearGradient>
      <linearGradient id="rubber" x2=".8" y2=".9">
        <stop stopColor="#45464a"/><stop offset=".48" stopColor="#151619"/><stop offset="1" stopColor="#060709"/>
      </linearGradient>
      <linearGradient id="shade"><stop stopColor="#191a1e"/><stop offset=".6" stopColor="#191a1e" stopOpacity="0"/></linearGradient>
    </defs>
    <g transform="rotate(23 140 90)">
      {[0,1,2].map(i=><g key={i} transform={`translate(${76+i*39} 89) scale(.62 1)`}>
        <ellipse rx="113" ry="121" fill="url(#rim)"/>
        <ellipse cx="22" rx="105" ry="121" fill="url(#rubber)" stroke={i===1?"#ff762c":"#636469"} strokeWidth={i===1?6:2}/>
        <circle cx="22" r="85" fill="none" stroke="#09090b" strokeWidth="9"/>
        <circle cx="22" r="75" fill="none" stroke="#ffffff" strokeOpacity=".14"/>
        <circle cx="22" r="46" fill="url(#rim)"/>
        <circle cx="22" r="33" fill="#060608"/>
        <text x="22" y="-88" fontSize="17" fontWeight="900" textAnchor="middle" fill="#eee">DRD</text>
      </g>)}
    </g>
    <rect width="180" height="200" fill="url(#shade)"/>
  </svg>
}
