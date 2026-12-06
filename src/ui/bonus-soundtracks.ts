import storm from '../media/bonus-storm.mp3?url'
import prism from '../media/bonus-prism.mp3?url'
import forge from '../media/bonus-forge.mp3?url'
import relic from '../media/bonus-relic.mp3?url'
import tidal from '../media/bonus-tidal.mp3?url'
import type { BonusLook } from './bonus-presentation'

export const bonusSoundtracks: Record<BonusLook,{title: string; url: string; source: string}> = {
  storm:{title:'Titan',url:storm,source:'https://www.scottbuckley.com.au/library/titan/'},
  prism:{title:'Machina',url:prism,source:'https://www.scottbuckley.com.au/library/machina/'},
  forge:{title:'Catalyst',url:forge,source:'https://www.scottbuckley.com.au/library/catalyst/'},
  relic:{title:'Signal to Noise',url:relic,source:'https://www.scottbuckley.com.au/library/signal-to-noise/'},
  tidal:{title:'The Great Sea',url:tidal,source:'https://www.scottbuckley.com.au/library/the-great-sea/'},
}
