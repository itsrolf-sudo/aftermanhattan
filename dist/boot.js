import {createTitle} from './title.js'

// Paint the opening before the engine and scene modules have to be parsed.
const title=createTitle()
import('./main.js').then(({init})=>init(title)).catch(error=>{
  console.error(error)
  title.failure('The waterfront could not load. Check your connection and try again.')
})
