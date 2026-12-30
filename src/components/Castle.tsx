// The homepage castle at night. Its 13 lights, the gate first, take their color
// from `windows`. Fits a viewBox of "470 20 340 262".
export function Castle({ windows }: { windows: (i: number) => string }) {
  return (
    <g transform="translate(475 38) scale(.785)">
    <path d="M175 300V86h70V300Z" fill="#8a1f3a"/>
    <path d="M210.0 300V86h35.0V300Z" fill="#74152e"/>
    <path d="M168 86L210.0 22L252 86Z" fill="#a3213f"/>
    <path d="M210.0 22L252 86H210.0Z" fill="#5c0d22"/>
    <path d="M110 300V130h52V300Z" fill="#8a1f3a"/>
    <path d="M136.0 300V130h26.0V300Z" fill="#74152e"/>
    <path d="M105 130h62v12h-62Z" fill="#8a1f3a"/>
    <path d="M105 131v-10h12.40v10h12.40v-10h12.40v10h12.40v-10h12.40v10Z" fill="#8a1f3a"/>
    <path d="M258 300V130h52V300Z" fill="#8a1f3a"/>
    <path d="M284.0 300V130h26.0V300Z" fill="#74152e"/>
    <path d="M253 130h62v12h-62Z" fill="#8a1f3a"/>
    <path d="M253 131v-10h12.40v10h12.40v-10h12.40v10h12.40v-10h12.40v10Z" fill="#8a1f3a"/>
    <path d="M50 300V196H370V300Z" fill="#8a1f3a"/>
    <path d="M210 300V196H370V300Z" fill="#74152e"/>
    <path d="M50 197v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12h13.91v-12h13.91v12Z" fill="#8a1f3a"/>
    <path d="M20 300V160h56V300Z" fill="#8a1f3a"/>
    <path d="M48.0 300V160h28.0V300Z" fill="#74152e"/>
    <path d="M13 160L48.0 102L83 160Z" fill="#a3213f"/>
    <path d="M48.0 102L83 160H48.0Z" fill="#5c0d22"/>
    <path d="M344 300V160h56V300Z" fill="#8a1f3a"/>
    <path d="M372.0 300V160h28.0V300Z" fill="#74152e"/>
    <path d="M337 160L372.0 102L407 160Z" fill="#a3213f"/>
    <path d="M372.0 102L407 160H372.0Z" fill="#5c0d22"/>
    <path d="M172 300V206h76V300Z" fill="#8a1f3a"/>
    <path d="M168 207v-11h12.00v11h12.00v-11h12.00v11h12.00v-11h12.00v11h12.00v-11h12.00v11Z" fill="#8a1f3a"/>
    <path d="M186 300V254a24 24 0 0 1 48 0V300Z" fill={windows(0)}/>
    <path d="M205 134v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(1)}/>
    <path d="M205 172v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(2)}/>
    <path d="M131 182v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(3)}/>
    <path d="M279 182v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(4)}/>
    <path d="M43 208v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(5)}/>
    <path d="M43 244v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(6)}/>
    <path d="M367 208v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(7)}/>
    <path d="M367 244v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(8)}/>
    <path d="M104 254v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(9)}/>
    <path d="M138 254v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(10)}/>
    <path d="M272 254v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(11)}/>
    <path d="M306 254v-17.0a5.0 5.0 0 0 1 10 0v17.0Z" fill={windows(12)}/>
    <path d="M210 22V-6" stroke="#74152e" strokeWidth="3"/>
    <path d="M211 -6l26 8-26 8Z" fill="#a3213f"/>
    </g>
  );
}
