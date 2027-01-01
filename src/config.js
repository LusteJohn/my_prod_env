export const asset = k => `/assets/${k}.webp`
// positions are percentages of the page: [left, top, width, height, rotation]
export const LAYOUTS = [
  { name: 'Letter and one photo', letter: [4,20,76,39,0], photos: [[28,63,52,31,2]], spots: [[81,24,17],[4,63,21]], tapes: [[30,17.5,24,-3],[42,61,24,3]] },
  { name: 'Two photos and a note', letter: [4,58,76,36,0], photos: [[4,20,44,33,-2],[52,20,44,33,2]], spots: [[81,60,17]], tapes: [[15,18,22,-5],[63,18,22,5],[30,55.5,24,2]] },
  { name: 'Long letter', letter: [4,20,76,74,0], photos: [], spots: [[81,23,17],[81,62,17]], tapes: [[30,17.5,26,-2]] },
]
export const FLOWERS = [['f0','f1','f3'],['g0','g1','g5'],['g2','g3','g7'],['g4','g6','f4']]
export const FLOWER_NAMES = ['Dried roses','Blush and lavender','Sunny meadow','Pink garden']
export const TAPES = ['Movie ticket','Old handwriting','Rose vine','Daisy field','Butterflies','Sunflowers','Gold swirls','Olive','Kraft','Green-brown','Tan fold','Brown']
export const PAPERS = ['Floral parchment','Lined parchment','Blush parchment','Old parchment','Notebook lines','Grid paper','Cream note']
export const CATEGORIES = ['Achievement','Celebration','Random things','Problems','Gratitude','Date memory','Open when you miss me']
export const blankPage = () => ({ t: 'Our Story', c: 'Date memory', w: '', l: '0', p: '0', tp: '0', fl: '0', m: 'Write the first memory here.', i: [] })
