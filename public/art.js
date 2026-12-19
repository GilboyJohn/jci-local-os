export function shore() {
  return `<svg aria-hidden="true" viewBox="0 0 540 240" preserveAspectRatio="xMaxYMax meet"><circle cx="360" cy="92" r="63" fill="#ffd179"/><path fill="#578fed" d="M0 240L188 74L239 123L292 65L420 178L538 94L540 240Z"/><path d="M0 240L174 152L220 164L306 120L398 170L515 118L540 135V240Z" fill="#3470cf"/>
<g class="skyline" fill="#092958">${Array.from({ length: 17 }, (_, i) => `<path d="M${82 + i * 28} 201v-${30 + ((i * 47) % 80)}h23V201Z"/>`).join('')}</g>
<path d="M55 201H540V240H0Z" fill="#76b4ec"/><path d="M60 213H480M210 228H530M185 219H355" stroke="white" opacity=".7" stroke-width="3"/><path d="M146 202H540M260 201V100M433 201V100M260 113Q345 245 433 113M260 113L149 200M433 113L540 200" stroke="#f7fbff" stroke-width="5" fill="none"/></svg>`
}
