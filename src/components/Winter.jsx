import { useEffect,useRef } from 'react'
import {useLocation} from 'react-router-dom'
import { mountWeather } from '../lib/weather'
import { bahiaDate } from '../lib/bookingRules'
export default function Winter({paused=false,interior=false}) {
const root=useRef(null), skip=useLocation().pathname==="/"&&interior
useEffect(()=>{
if(skip)return
const media=matchMedia('(prefers-reduced-motion: reduce)')
const target=root.current
let clean
function draw(){
clean?.()
if(!paused && (!interior || !media.matches) && bahiaDate().slice(5,7)==='12')clean=mountWeather(target,false,true)
}
draw()
media.addEventListener('change',draw)
return ()=>{ clean?.();media.removeEventListener('change',draw) }
},[paused,interior,skip])
if(skip)return null
  return (
    <div ref={root} className={interior?"weather inside-weather":"weather"} aria-hidden="true">
      <canvas id="snow"></canvas>
      <svg id="sleigh" viewBox="0 0 260 64" fill="currentColor">
        <defs>
          <g id="deer">
            <path d="M10 26Q5 26 3 20L12 23Q16 18 26 20Q33 23 37 15L40 10L45 9L51 13L49 16L44 15L40 24Q38 33 26 29L17 30Q11 31 10 26Z" />
            <path
              d="M43 11L38 6L37 1M39 7L33 5L31 2M35 6L33 9M44 10L43 5L47 2M44 6L41 3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            <g className="hooves" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M17 27L11 34L2 37M32 27L42 29L48 36" />
            </g>
            <g className="hooves other" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M21 27L18 34L12 40M33 27L38 34L46 40" />
            </g>
          </g>
        </defs>
        <g transform="translate(4 4) rotate(-5 130 30)">
          <path d="M4 22Q16 24 20 30L49 33Q64 34 62 25Q71 38 58 43H23Q13 42 11 32L4 22ZM23 31L14 15L28 11L34 31ZM29 30L31 19L41 20L44 32Z" />
          <path d="M39 29Q36 21 44 17L50 17L57 24L63 23L64 26L53 27L51 34H38Z M42 13Q42 7 49 9Q56 12 51 17L49 21L45 18Z M37 10L41 4L47 4L53 10Z" />
          <circle cx="36" cy="10" r="2" />
          <g stroke="currentColor" fill="none">
            <path d="M12 49H60Q76 48 70 40M25 41L22 49M53 42L51 49" strokeWidth="2.7" />
            <path d="M61 24Q77 37 112 22Q136 30 174 22Q194 31 238 20" strokeWidth="1.15" />
          </g>
          <use href="#deer" x="76" y="5" />
          <use href="#deer" x="136" y="1" />
          <use href="#deer" x="196" y="-3" />
          <circle cx="247" cy="10" r="1.9" fill="#f2b90d" />
        </g>
      </svg>
    </div>
  )
}
