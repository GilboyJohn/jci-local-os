// A coastal chapter at sunrise. Paths and building silhouettes are original.
// Decorative art is separate from the project data shown in the overview.
const series = (n, draw) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')

function skyline() {
  const blocks = [
    [4, 35, 26],
    [42, 44, 50],
    [87, 21, 40],
    [117, 33, 69],
    [155, 23, 46],
    [185, 39, 87],
    [234, 28, 57],
    [267, 27, 38],
    [310, 18, 94],
    [331, 47, 67],
    [383, 36, 40],
    [427, 24, 33],
    [455, 27, 70],
    [488, 36, 92],
    [529, 22, 125],
    [556, 32, 72],
    [591, 43, 157],
    [641, 42, 190],
    [689, 31, 84],
    [726, 48, 130],
  ]
  return blocks
    .map(([x, w, h], i) => {
      const y = 352 - h,
        rows = Math.floor((h - 12) / 11)
      return `<g transform="translate(${x} ${y})">
      <path d="M0 0h${w}v${h}H0Z" fill="${['#2671bb', '#3a85c4', '#15519e'][i % 3]}"/>
      <path d="M0 0h${w * 0.24}v${h}H0Z" fill="#ffdea3"/>
      ${i % 3 === 0 ? '<path d="M4 0v-6h12v6m-6-6v-13" stroke="#336eb9" stroke-width="2" fill="#336eb9"/>' : ''}
      <path d="${series(rows, (r) => 'M' + w * 0.35 + ' ' + (r * 11 + 9) + 'h' + w * 0.52)}" stroke="#9ed8ee" stroke-dasharray="${i % 2 ? '4 3' : 'none'}" stroke-width="3"/>
    </g>`
    })
    .join('')
}
function palm(x, y, scale, flip) {
  return `<g fill="#092952" transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})">
    <path d="M-5 3Q48 70 47 238H75Q62 67 4-3Z"/>
    ${[-86, -51, -16, 14, 44, 74]
      .map(
        (
          angle,
          i,
        ) => `<g transform="rotate(${angle}) scale(${i % 2 ? 0.84 : 1})">
      <path d="M0 0Q-53 -51 -118 28Q-48 -24 0 0Z"/>
      <path d="${series(13, (n) => {
        const t = n / 13,
          x = -104 * t - 5,
          y = -36 * t + 55 * t * t
        return (
          'M' +
          x +
          ' ' +
          (y - 5) +
          'q-12 11 -18 ' +
          (19 + 13 * Math.sin(t * 3.14)) +
          'q6 -18 24 -29Z'
        )
      })}"/>
    </g>`,
      )
      .join('')}
    <path d="M-2 0Q70 -71 139 25L118 14L133 28L99 12L105 24L73 6L78 16L55 1L57 9L28 -4Z"/>
  </g>`
}
export function shore() {
  return `<svg class="shore" viewBox="0 0 760 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="daybreak" x2="0" y2="1">
        <stop stop-color="#72c1f5"/><stop offset=".54" stop-color="#ffdfb0"/><stop offset="1" stop-color="#f6a374"/>
      </linearGradient>
      <linearGradient id="tide" x2="0" y2="1">
        <stop stop-color="#72dcd5"/><stop offset="1" stop-color="#2178ad"/>
      </linearGradient>
    </defs>
    <path fill="url(#daybreak)" d="M0 0H760V540H0Z"/>
    <circle cx="445" cy="165" r="100" fill="#fff3b0"/>
    <g fill="#fff8d6" opacity=".9">
      <path d="M16 109h75q33-36 70-13q59-57 121 1q38-13 66 12l-27 2H16Zm221 15h133l17 3H202Z"/>
      <path d="M433 178h83q22-23 56-17q52-53 111-5q32-7 72 20H433Zm161 10h134l-27 4H569Z"/>
    </g>
    <g class="seabirds" fill="none" stroke="#173c69" stroke-width="3.3" stroke-linecap="round">
      <path d="M352 151q9-2 14 4q3-10 12-13M393 123q13 0 21 9q6-13 15-14M305 132q6 0 10 6q3-7 9-8"/>
    </g>
    <path d="M0 294L96 231l28-3l48-25l19-22l23-8l35-36l20 19l13 2l53 51l32 10l57 39l33-4l58-41l17 3l33-25l32 26l18-4l57 37l88-27v145H0Z" fill="#71a7ce"/>
    <path d="M249 137l-14 43l10-9l-12 24l57 5l-11-21l54 41l42 11l-39-24l-54-49l-13-2Z" fill="#91becf"/>
    <path d="M0 298L90 245l26-2l55-38l26 19l50 17l22-7l86 48l64 5l34-16l41-13l54-26l33 16l90-45l89-6v161H0Z" fill="#407ab3"/>
    ${skyline()}
    <path d="M0 347Q135 315 211 338T505 341Q655 319 760 337V380H0Z" fill="#165190"/>
    <path d="M0 359H760V540H0Z" fill="url(#tide)"/>
    <path d="M0 362H760M175 378H450M29 394H277M455 399H707M122 465H340M526 475H698M90 424H279" fill="none" stroke="#b1efe5" stroke-width="3"/>
    <path d="${series(23, (i) => 'M' + (424 - i * 1.6 + 23 * Math.cos(i * 5.9)) + ' ' + (360 + 6 * i) + 'h' + (40 + 21 * Math.sin(i * 4.1) + i * 2))}" stroke="#ffefab" stroke-width="3.5" stroke-linecap="round"/>
    <g fill="#173c69">
      <path d="M119 321L693 317V325L119 330ZM207 325H220L223 372H205ZM517 320H530L532 371H515Z"/>
      <path d="M200 367L207 216H215L225 367H215L211 283L208 367ZM502 366L516 176H526L541 366H528L522 256L515 366Z" fill="#fff6d4"/>
      <path d="M128 321H689M211 225L85 321M211 225Q345 414 521 185L731 321" stroke="#fffcdf" stroke-width="4" fill="none"/>
      <path d="${series(18, (i) => 'M' + (211 + (268 * i) / 18 + 42 * (i / 18) ** 2) + ' ' + (225 + (378 * i) / 18 - 418 * (i / 18) ** 2) + 'V320')}" stroke="#fffcdf" stroke-width="1.8" fill="none"/>
    </g>
    <g class="boat">
      <path d="M280 428l77-4l-18 12h-46Z" fill="#113761"/>
      <path d="M317 359l-2 62h-32Zm5 10l23 50h-23Z" fill="#fff9dd"/>
      <path d="M317 355v70M277 438h68" stroke="#143963" stroke-width="2"/>
    </g>
    <path d="M0 431q101-45 170 10t239 47q79-2 155-32t196-38V540H0Z" fill="#136389"/>
    ${palm(626, 280, 1.17, false)}${palm(740, 361, 0.73, true)}
    <path d="M0 459Q119 433 183 486Q333 512 418 501Q514 458 565 463Q569 433 600 437Q617 413 666 427Q680 398 713 403Q730 371 760 384V540H0Z" fill="#0c3f68"/>
    <path d="M0 431L66 473Q113 437 145 485Q180 473 228 505L391 540H0ZM379 540q101-14 154-46q27-31 55-29q8-22 37-17q7-22 46-18q19-14 46-9q8-23 43-25v144Z" fill="#092952"/>
    <g fill="#2a968f">
      ${series(16, (n) => `<path transform="translate(${540 + n * 15} ${535 - 2 * n}) rotate(${-60 + ((n * 29) % 115)})" d="M0 0q-30-30 3-${54 + (n % 3) * 14}Q19 -32 0 0Z"/>`)}
    </g>
    <path fill="#092952" d="M475 540Q540 519 592 530Q667 500 760 504V540Z"/>
  </svg>`
}
