// Romanizacion revisada del coreano: silabas, batchim, enlace, asimilacion,
// diptongos y texto mixto.

import { romanizar, tieneHangul } from '../../../lib/voz/romanizacion.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Silabas basicas y consonantes')

comprobarIgual(
  romanizar('가나다라마바사아자차카타파하'),
  'ganadaramabasaajachakatapaha',
  'cada consonante inicial usa su romanizacion',
)
comprobarIgual(romanizar('까따빠싸짜'), 'kkattappassajja', 'las consonantes tensas doblan la letra')

describir('Vocales y diptongos')

const vocales = [
  ['ㅏ', 'a'],
  ['ㅐ', 'ae'],
  ['ㅑ', 'ya'],
  ['ㅒ', 'yae'],
  ['ㅓ', 'eo'],
  ['ㅔ', 'e'],
  ['ㅕ', 'yeo'],
  ['ㅖ', 'ye'],
  ['ㅗ', 'o'],
  ['ㅘ', 'wa'],
  ['ㅙ', 'wae'],
  ['ㅚ', 'oe'],
  ['ㅛ', 'yo'],
  ['ㅜ', 'u'],
  ['ㅝ', 'wo'],
  ['ㅞ', 'we'],
  ['ㅟ', 'wi'],
  ['ㅠ', 'yu'],
  ['ㅡ', 'eu'],
  ['ㅢ', 'ui'],
  ['ㅣ', 'i'],
]

vocales.forEach(([jamo, esperado], indice) => {
  const codigo = 0xac00 + (11 * 21 + indice) * 28
  comprobarIgual(
    romanizar(String.fromCharCode(codigo)),
    esperado,
    `la vocal ${jamo} se romaniza ${esperado}`,
  )
})

describir('Batchim al final de la palabra')

const finales = [
  ['국', 'guk'],
  ['밭', 'bat'],
  ['꽃', 'kkot'],
  ['옷', 'ot'],
  ['있', 'it'],
  ['강', 'gang'],
  ['산', 'san'],
  ['밤', 'bam'],
  ['물', 'mul'],
  ['닭', 'dak'],
  ['삶', 'sam'],
  ['여덟', 'yeodeol'],
  ['값', 'gap'],
  ['넋', 'neok'],
]

for (const [palabra, esperado] of finales) {
  comprobarIgual(romanizar(palabra), esperado, `${palabra} se romaniza ${esperado}`)
}

describir('Enlace con vocal (연음)')

const enlaces = [
  ['한국어', 'hangugeo'],
  ['국어', 'gugeo'],
  ['옷이', 'osi'],
  ['있어요', 'isseoyo'],
  ['했어요', 'haesseoyo'],
  ['좋아요', 'joayo'],
  ['앉아요', 'anjayo'],
  ['닭이', 'dalgi'],
  ['싫어요', 'sireoyo'],
  ['값이', 'gapsi'],
  ['많아요', 'manayo'],
  ['핥아', 'halta'],
  ['여덟이', 'yeodeolbi'],
  ['넋이', 'neoksi'],
  ['삶이', 'salmi'],
]

for (const [palabra, esperado] of enlaces) {
  comprobarIgual(romanizar(palabra), esperado, `${palabra} se romaniza ${esperado}`)
}

describir('Asimilacion, nasalizacion y lateralizacion')

const asimilaciones = [
  ['감사합니다', 'gamsahamnida'],
  ['합니다', 'hamnida'],
  ['국민', 'gungmin'],
  ['종로', 'jongno'],
  ['독립', 'dongnip'],
  ['백마', 'baengma'],
  ['왕십리', 'wangsimni'],
  ['별내', 'byeollae'],
  ['강릉', 'gangneung'],
  ['협력', 'hyeomnyeok'],
  ['담력', 'damnyeok'],
  ['신라', 'silla'],
  ['대관령', 'daegwallyeong'],
  ['연락', 'yeollak'],
  ['칠곡', 'chilgok'],
  ['임실', 'imsil'],
  ['구리', 'guri'],
  ['설악', 'seorak'],
  ['울릉', 'ulleung'],
  ['맞는', 'manneun'],
  ['있는', 'inneun'],
  ['없는', 'eomneun'],
]

for (const [palabra, esperado] of asimilaciones) {
  comprobarIgual(romanizar(palabra), esperado, `${palabra} se romaniza ${esperado}`)
}

describir('Aspiracion, palatalizacion y ㅎ final')

const especiales = [
  ['좋고', 'joko'],
  ['놓다', 'nota'],
  ['낳지', 'nachi'],
  ['잡혀', 'japyeo'],
  ['굳히다', 'guchida'],
  ['같이', 'gachi'],
  ['해돋이', 'haedoji'],
  ['놓는', 'nonneun'],
  ['많은', 'maneun'],
  ['않는', 'anneun'],
  ['않고', 'anko'],
  ['많다', 'manta'],
  ['싫다', 'silta'],
]

for (const [palabra, esperado] of especiales) {
  comprobarIgual(romanizar(palabra), esperado, `${palabra} se romaniza ${esperado}`)
}

describir('La tensificacion no se refleja en la escritura')

const tensas = [
  ['학교', 'hakgyo'],
  ['국수', 'guksu'],
  ['압구정', 'apgujeong'],
  ['낙동강', 'nakdonggang'],
  ['죽변', 'jukbyeon'],
  ['낙성대', 'nakseongdae'],
  ['합정', 'hapjeong'],
  ['팔당', 'paldang'],
  ['샛별', 'saetbyeol'],
  ['울산', 'ulsan'],
  ['벚꽃', 'beotkkot'],
]

for (const [palabra, esperado] of tensas) {
  comprobarIgual(romanizar(palabra), esperado, `${palabra} se romaniza ${esperado}`)
}

describir('Texto mixto y casos de borde')

comprobarIgual(
  romanizar('안녕하세요! Hello 123'),
  'annyeonghaseyo! Hello 123',
  'mezcla hangul, latin y numeros sin tocar el resto',
)
comprobarIgual(romanizar('저는 민수예요.'), 'jeoneun minsuyeyo.', 'mantiene la puntuacion final')
comprobarIgual(
  romanizar('안녕하세요, 반갑습니다!'),
  'annyeonghaseyo, bangapseumnida!',
  'cada palabra se romaniza por separado',
)
comprobarIgual(romanizar(''), '', 'texto vacio devuelve vacio')
comprobarIgual(romanizar('Hello'), 'Hello', 'texto sin hangul se conserva igual')
comprobarIgual(romanizar('ㅋㅋ'), 'ㅋㅋ', 'los jamo sin silaba no se alteran')

comprobar(tieneHangul('안녕'), 'tieneHangul detecta silabas hangul')
comprobar(!tieneHangul('hello'), 'tieneHangul es falso con latin')
comprobar(!tieneHangul(''), 'tieneHangul es falso con texto vacio')
