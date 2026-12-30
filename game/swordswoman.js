// Original ink portrait. Every wash is clipped to its own contour.
window.drawSwordswoman = function(c, {stage=4, light=-.7, strength=1, hatch=true, rim=true}={}) {
  c.save()
  c.lineJoin=c.lineCap='round'
  const K='#100f1a', W='#fff', tone=(color,gray)=>stage===0?W:stage===1?gray:color
  const hair=tone('#161625','#363636'), silk=tone('#b31336','#888'), red=tone('#fa3942','#bbb'),
    gold=tone('#ffc568','#ddd'), skin=tone('#ffe1ca','#fafafa'), robe=tone('#28314b','#666'),
    pearl=tone('#fff2dc','#eee'), glow=tone('#ffdd97','#fff'), blue=tone('#515d80','#999')
  function path(d,f=K,w=0,s=K){
    const p=new Path2D(d)
    if(f){c.fillStyle=f;c.fill(p)}
    if(w){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
    return p
  }
  const line=(d,w=2,s=K)=>path(d,null,w,s)
  function dot(x,y,r,f,w=0){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=f;c.fill()
    if(w){c.lineWidth=w;c.strokeStyle=K;c.stroke()}
  }
  function shade(d,f,x,y,b,h,depth=.75){
    const p=path(d,f,4)
    if(!stage)return
    c.save();c.clip(p)
    const mid=x+b*(.5+light*.23)
    c.globalAlpha*=Math.min(.96,depth*strength*Math.abs(light))
    c.translate(mid,y);c.scale(light<0?-1:1,1)
    path(`M${-2*b} 0H${b*.1}l${-b*.23} ${h*.4}l${b*.17} ${-h*.13}l${-b*.18} ${h*.45}l${b*.27} ${h*.3}H${-2*b}Z`,tone('#292042','#333'))
    c.restore()
    if(rim){
      c.save();c.clip(p);c.translate(-8*light,6);c.strokeStyle=glow;c.lineWidth=5;c.stroke(p);c.restore()
    }
  }
  function strokes(x,y,n,dx,dy,len,ink=K){
    if(!hatch)return
    c.save();c.translate(x,y)
    for(let i=0;i<n;i++){
      const h=len*(.4+.6*Math.sin(i*Math.PI/n))
      path(`M0 0l${-.59*h} ${h}L2 0Z`,ink);c.translate(dx,dy)
    }
    c.restore()
  }
  // Windblown ponytail and silk cords
  shade('M430 180C495 -30 681 146 840 -36Q784 65 694 79Q802 60 850 18C738 231 582 65 525 222C678 131 761 364 845 182C824 343 682 322 640 280Q693 351 831 338C697 422 613 322 583 358Q689 486 878 401C804 489 725 503 665 472L820 593L381 702Z',hair,410,-60,420,800)
  line('M476 102C604 29 689 128 817 -47M579 235C703 215 767 364 829 239M601 312Q762 491 856 337',3)
  path('M490 158Q547 85 707 97Q575 115 536 147L567 117Z M554 222C639 148 746 348 820 242C767 362 630 198 554 222',stage?blue:K)
  path('M500 124C656 256 736 12 848 83L820 137C686 70 687 330 491 147Z',silk,4)
  path('M508 136C678 238 719 51 828 86C715 63 681 254 508 136',red)
  path('M493 138C319 24 103 271 -58 30L-38 113C146 306 291 56 493 138',silk,4)
  line('M421 115C218 59 106 270 -40 69',3,gold)
  shade('M350 154C352 25 512 -4 556 80C587 143 519 205 487 212Z',hair,345,12,224,192)
  line('M381 121Q440 -20 535 72M411 123Q506 -13 548 102',3,stage?blue:K)
  path('M337 127Q458 69 549 175L532 206Q413 116 340 158Z',silk,4)
  line('M355 130Q451 90 544 185',4,gold)
  line('M286 199L629 55',10)
  line('M286 199L629 55',5,gold)
  for(const [x,y,r] of [[620,58,14],[595,68,9],[640,50,7]])dot(x,y,r,gold,3)
  shade('M250 419C105 191 322 52 466 123C635 183 540 361 650 445Q804 583 812 489C809 608 671 578 626 523Q659 627 802 630L573 784L99 716Q289 607 250 419Z',hair,200,100,448,601)
  // Shoulder, collar, neck
  shade('M-40 1030L64 811Q84 739 156 717L302 643L476 537L592 572Q736 588 783 736L871 1040Z',robe,0,536,810,496)
  // The jaw always casts a shadow, even in frontal light.
  const neck=path('M292 669Q345 623 328 499L502 370Q485 525 578 599L346 786Z',skin,4)
  if(stage){
    c.save();c.clip(neck)
    c.globalAlpha=Math.min(1,.78*strength)
    path(`M318 492L509 405L527 512Q${442-light*44} 561 364 637L385 573L327 593Z`,tone('#9a5460','#777'))
    c.globalAlpha=.33*strength
    path('M322 497L488 433Q454 519 359 587L316 552Z',tone('#57263e','#444'))
    c.restore()
  }
  line('M348 571Q355 622 335 660M475 566L412 660',2)
  strokes(390,554,14,6,-5,42)
  shade('M306 563Q279 616 413 773L331 853Q248 713 227 653Z',pearl,218,550,190,315,.37)
  path('M282 595Q281 664 388 792L343 799Q260 676 265 615Z',silk,3)
  shade('M520 508Q509 586 126 1018L327 1015Q641 621 595 556Z',pearl,215,500,375,460,.38)
  shade('M575 533Q545 657 138 1021H375Q699 666 645 589Z',silk,226,532,392,468)
  line('M591 555Q566 675 239 983M608 574Q565 706 305 950',4,gold)
  path('M649 603L564 831L749 653L650 785L798 720L662 1012H390Q650 720 649 603',stage?hair:K)
  path('M74 828Q154 716 225 714L155 759L267 737L58 900Z',stage?blue:K)
  strokes(670,654,17,4,3,93)
  // Cheek and jaw
  const cheek=path('M254 290Q249 342 264 398L269 447Q271 484 354 556Q365 566 378 560Q473 511 492 461L525 364L448 190Z',skin,4)
  if(stage){
    c.save();c.clip(cheek)
    const wash=(d,a,color='#ac5764',gray='#737373')=>{
      c.globalAlpha=Math.min(.94,a*strength)
      path(d,tone(color,gray))
    }
    // Distinct planes for the near and far cheek of the turned face.
    const right=Math.max(light,0),left=Math.max(-light,0)
    wash('M240 253L332 305Q296 366 329 399L308 410Q298 431 314 439Q296 481 329 516Q349 544 382 562H235Z',.035+.54*right)
    wash('M525 240L399 295L363 378L396 395Q390 408 380 413Q417 442 407 469Q395 524 352 561L349 573H540Z',.025+.56*left)
    wash('M332 398L346 396L337 441L353 456L329 451L320 455Z',.1+.45*right)
    wash('M341 446L347 413L353 436L373 458L348 456Z',.08+.46*left)
    wash('M346 505Q363 501 379 501L359 511Z',.32)
    wash('M260 442Q299 495 366 548Q431 507 504 421L507 523L354 586Z',.25)
    c.translate(-12*light,4)
    wash('M241 302L407 204L514 277L510 424Q460 362 419 302L380 359L388 331Q360 356 346 390L354 344Q298 368 255 388Z',.4)
    wash('M252 357Q297 384 332 391L311 401L261 383ZM373 380Q417 369 463 337L450 368L395 380Z',.38)
    c.restore()
  }
  path('M342 413L331 450L343 457L335 449Z M344 460Q351 455 357 459L350 459Z')
  path('M332 494L355 485L363 486L390 479Q368 497 351 498Z',tone('#b63946','#aaa'))
  path('M329 495Q350 486 361 489L394 478L365 491Q357 490 329 495')
  line('M352 504L366 502',1.8)
  strokes(291,437,6,5,-2,12,tone('#d67d72','#888'))
  strokes(414,422,10,5,-2,13,tone('#d67d72','#888'))
  function eye(x,y,scale,a){
    c.save();c.translate(x,y);c.rotate(a);c.scale(scale,Math.abs(scale))
    path('M-6 -17Q36 -24 78 -51L97 -51Q34 -21 7 -14Z')
    line('M4 -7Q34 -24 66 -21',1.5)
    const socket=path('M0 6Q32 -22 82 -11Q64 24 27 16Z',W,2)
    c.save();c.clip(socket)
    dot(36,0,19,tone('#d67931','#999'),3)
    dot(36,-3,12,K)
    path('M21 3L33 13L43 12L50 5Q38 26 21 3',gold)
    path('M-2 3Q49 -7 84 0L88 -25L0 -21Z','rgba(18,12,34,.33)')
    dot(27,-6,5,W);dot(45,7,2.5,W)
    c.restore()
    path('M-2 9Q20 -20 67 -16L93 -26L84 -17L98 -20L74 1L78 -9Q33 -18 -2 9M55 15L79 6L70 7Z')
    line('M16 17L31 21',1.25)
    c.restore()
  }
  eye(383,388,1.05,-.22)
  eye(326,403,-.65,.16)
  dot(448,412,2.3,K)
  shade('M485 375Q507 318 534 342Q557 370 502 427Q490 438 483 426',skin,481,330,62,110,.29)
  line('M494 387Q518 330 525 358Q529 372 505 395L501 413',3)
  // Forelocks
  shade('M405 196C344 355 170 336 211 557Q172 472 226 387Q125 498 -38 390Q181 446 213 290Q252 71 446 141Q566 179 545 327L491 374Q499 290 405 196Z',hair,177,119,397,449)
  path('M393 193C287 274 278 333 136 395Q263 326 271 271L261 305Q287 227 393 193M431 168Q521 193 519 316L505 263L506 277Z',stage?blue:K)
  line('M396 166Q273 183 243 311M380 154Q262 176 225 329M469 172Q542 220 533 307',2,stage?blue:K)
  shade('M390 185Q435 252 369 337L404 299Q390 336 338 390Q437 322 427 257C533 365 387 520 605 635Q503 565 505 441Q519 257 390 185',hair,389,168,163,469)
  line('M399 230C361 310 209 319 237 512M394 229Q390 324 227 365Q82 440 -12 310M436 256C537 398 359 484 688 618M494 398Q483 545 703 536Q777 540 819 588',2.5)
  line('M398 245Q377 336 259 356Q121 384 84 488Q69 543 -12 552M469 324C456 442 527 492 701 454',1.5)
  strokes(295,258,14,4,-3,40,stage?blue:K)
  for(let i=0;i<6;i++){
    c.save();c.translate(543,261);c.rotate(i*Math.PI/3)
    path('M0 0Q-26 -23 0 -36Q26 -23 0 0',silk,2)
    line('M0 0L0 -22',2,gold);c.restore()
  }
  dot(543,261,10,gold,3)
  line('M559 283Q608 416 499 424',5)
  line('M559 283Q608 416 499 424',2,gold)
  for(let i=0;i<7;i++)dot(500+i*3,423+i*9,4,gold,1)
  path('M521 484L537 507L531 537L511 512Z',gold,3)
  path('M531 537Q543 581 592 608L555 599Q537 582 531 537',red,2)
  // Scarf tails
  shade('M324 744C174 476 82 737 -62 512L-40 609C82 752 177 548 324 744',silk,-67,486,400,265)
  path('M316 732C137 527 53 741 -25 568C58 704 166 520 316 732',red)
  line('M298 711Q200 557 43 612L-44 620',3,silk)
  // Polished blade
  c.save();c.translate(-40,944);c.rotate(-.49)
  path('M0 0H1030V65H0Z',tone('#b5d7e0','#ccc'),5)
  path('M0 4H1030V26H0Z',robe,2)
  path('M0 54L1030 34V62H0Z',W,1)
  for(const x of [45,285,350,706,843]){
    c.save();c.translate(x,0)
    path('M0 4H36L-22 59H-84ZM51 4H59L4 57H-9Z',stage?'#ffffffaa':W)
    c.restore()
  }
  line('M0 5H1010',3,gold)
  strokes(535,30,21,6,0,14)
  c.restore()
  c.restore()
}
