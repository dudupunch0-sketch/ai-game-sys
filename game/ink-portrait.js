// The reference coordinates and masks belong to this specific line drawing.
(() => {
  const ink = new Image()
  const source = document.currentScript.src
  window.inkReady = new Promise((resolve,reject)=>{
    ink.onload=resolve
    ink.onerror=reject
    if(location.protocol==='file:'){
      // A file URL drawn into a canvas would prevent offline PNG export.
      const script=document.createElement('script')
      script.src=new URL('wolyoung-data.js',source).href
      script.onload=()=>{ink.src=window.wolyoungData;delete window.wolyoungData}
      script.onerror=reject
      document.head.append(script)
    } else ink.src=new URL('wolyoung.png',source).href
  })
  const hair='M167 250Q192 205 269 171Q295 153 338 148L335 143L255 130L245 122L340 132Q327 105 353 83Q356 52 397 56Q441 23 491 68Q520 65 527 109Q560 146 523 177L513 201Q544 225 555 344Q579 425 614 453Q653 478 741 490Q853 502 880 610Q838 521 741 494L634 483L728 570L800 636Q853 683 855 768L830 710Q864 834 807 913L777 957L671 932L310 686Q208 750 216 615Q226 580 196 537Q169 630 206 686Q157 658 161 549L175 497L170 551L177 506Q133 474 125 411Q111 344 92 459Q69 419 115 342Q135 270 167 250Z'
  const face='M162 413Q162 350 174 330Q193 304 231 317Q253 271 288 301C319 351 332 388 371 409Q411 435 460 426C474 375 512 382 514 432Q516 461 486 490Q475 505 465 505L445 510Q436 562 385 598Q323 655 288 650Q277 650 266 633L218 575Q186 534 177 449Z'
  const neck='M316 643Q405 582 464 492Q467 568 479 617Q457 648 318 781Q311 738 328 698Z'
  const cloth='M0 1009Q29 966 26 940L57 899L94 830L107 772L268 703L315 654L321 693L318 779L479 618L470 591L516 613Q535 655 554 675L597 702L641 728L762 803L856 1144H0Z'
  const blade='M25 1126L739 589L829 553L770 628L106 1126Z'
  const tie='M325 148Q362 93 465 144L478 177Q400 145 325 148M511 205Q607 307 699 253Q768 214 831 247L845 293Q786 233 681 276Q597 326 511 205M532 244Q592 325 657 338Q766 348 807 410L779 404L767 429Q750 361 685 352Q591 361 532 244'
  window.drawInkPortrait=(c,{stage,light=0,rim,strength=1,lightStudy})=>{
    c.save()
    c.scale(800/895,1000/1120)
    const fill=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
    const study=stage===2 && ['cel','mask'].includes(lightStudy) && [-1,0,1].includes(light)
    // Both studies share contours in the native coordinates of wolyoung.png.
    function plate(plane,cast,bounce){
      const [half,dark,warm]=lightStudy==='mask'
        ? ['#5361C9','#822D79','#FFD375']
        : ['#D68B88','#A35366','#FFCB91']
      fill(plane,half)
      fill(cast,dark)
      fill(bounce,warm)
    }
    function neckStudy(){
      if(light<0) plate(
        'M304 470H490V644L314 782Z',
        'M300 470H479L464 586Q420 652 344 687L321 692Z',
        'M470 576L474 613L398 697Q447 627 470 576Z')
      else if(light===0) plate(
        'M301 470H480L468 559Q413 656 320 708Z',
        'M302 470H476L452 551Q401 626 313 674Z',
        'M332 683Q392 655 425 612Q399 659 332 693Z')
      else plate(
        'M291 470H472L436 562Q383 628 346 683L337 775H285Z',
        'M305 473H458L408 574Q360 643 310 667Z',
        'M324 664L335 685L329 751L322 735Z')
    }
    function faceStudy(){
      // The far cheek turns below the outer canthus. Leave the sclera clear.
      if(light<0) plate(
        'M280 261H540V660H285Q371 581 374 511L350 480L379 458L399 419Q328 391 280 261Z '+
        'M267 431L304 425L272 456L245 501L247 525L275 542L255 559L224 531L236 501L239 465Z',
        'M147 265H463V450L396 429L417 452Q350 415 306 347L318 373L277 321Q255 322 238 347Q201 310 153 379Z '+
        'M399 423L457 420L451 494L393 566Q430 496 399 423Z M464 426Q482 386 503 411Q477 402 481 435Q506 454 466 479Q481 448 464 426Z '+
        'M225 531L248 540L270 540L251 550Z',
        'M441 511Q413 589 299 645Q394 570 441 511Z M368 481L402 455L388 475Z M494 474L468 495L471 502Z')
      else if(light===0) plate(
        'M150 411L186 451L193 499Q204 549 269 627Q287 650 319 629Q414 559 422 491L409 416L475 414L442 659H153Z '+
        'M241 476L239 518L267 541L249 556L224 531Z M463 425Q483 389 504 412Q477 410 482 435Q503 456 466 481Q479 456 463 425Z',
        'M149 260H446V449Q392 442 355 402L366 421Q320 389 285 323Q258 307 232 344Q188 311 157 374Z '+
        'M224 531L248 541L270 540L250 550Z M412 425Q440 482 404 535Q451 494 444 425Z',
        'M404 571L324 637Q378 606 404 571Z M205 544L229 584L214 567Z')
      else plate(
        'M151 262H225Q202 348 232 424L240 468L223 531L245 583L278 646L322 638L292 673H152Z '+
        'M400 422L432 421Q448 480 401 537Q439 476 400 422Z M224 530L267 542L239 555Z',
        'M143 270H454V433L386 427L402 445Q339 416 299 358L305 382L270 321Q243 324 220 363L219 345Q184 349 163 403Z '+
        'M159 385L183 446L199 514L195 534L159 506Z M239 469L224 530L239 548L207 540Z M467 434Q488 432 483 458L466 477Q480 454 467 434Z',
        'M183 481L201 529L233 586Q197 546 183 481Z M248 593L279 637L265 625Z M193 478L216 482L203 486Z')
      plate('M173 415Q220 425 234 451L203 438Z M269 435Q325 400 376 398Q316 414 292 449Z M260 596Q280 603 301 594L280 610Z',
        'M264 598L293 598L278 604Z','M235 515L241 491L241 514L231 528Z')
    }
    const palette=(rgb,gray)=>stage===1?gray:rgb
    const contrast=Math.max(.35,Math.min(1.5,strength))
    const right=Math.max(0,light), left=Math.max(0,-light)
    function tone(path,rgb,gray,amount){
      if(amount<=0)return
      c.save()
      c.globalAlpha*=Math.min(1,amount*contrast)
      fill(path,palette(rgb,gray))
      c.restore()
    }
    function layer(d,color,details){
      c.save()
      c.clip(new Path2D(d))
      c.fillStyle=color
      c.fillRect(0,0,895,1120)
      details()
      if(rim && !(study && (d===neck || d===face))){
        c.lineWidth=5
        c.strokeStyle=palette('#ffcf88','#fafafa')
        c.translate(-3*light,2)
        c.stroke(new Path2D(d))
      }
      c.restore()
    }
    if(stage>0){
      if(stage===1){
        c.fillStyle='#fafafa'
        c.fillRect(0,0,895,1120)
      }
      layer(hair,palette('#423857','#666'),()=>{
        tone('M66 485L173 248Q229 329 343 173Q212 310 309 270Q464 404 542 337L571 447Q602 595 811 660L591 751L461 462L309 722L123 670Z','#100f28','#1b1b1b',.63)
        tone('M185 249Q250 192 321 174L284 200Q367 163 450 180Q401 186 367 210L386 190Q330 212 289 240L302 223L229 265L242 245Z M303 253Q382 323 491 332L466 340L512 341L454 368Q365 356 303 253 M534 378Q592 485 624 499L595 478L643 548Q586 509 534 378','#aca0c4','#ccc',.51-.21*light)
        tone('M365 152Q481 136 492 210Q482 185 436 173L452 186Z M379 267Q503 350 525 241Q523 303 478 318L494 305Q444 311 379 267 M552 381Q605 469 718 490L680 489Q745 527 769 584Q693 504 629 493Z','#cbbadb','#eee',.17+.42*right)
        tone('M164 249Q210 161 376 145Q245 185 236 258Q201 223 164 249M170 261Q98 367 139 484Q81 356 170 261','#eee3ff','#fff',.39*left)
        tone('M534 69Q553 408 811 538L874 952L486 781L386 420Q542 378 517 256Q455 176 534 69','#120e27','#151515',.38*left)
      })
      layer(tie,palette('#c62945','#777'),()=>fill('M516 220Q611 310 778 235L681 338L534 306Z',palette('#881334','#444')))
      fill('M245 121L340 132L334 143L246 127ZM506 175L579 169L614 164L621 183L553 190L590 204L586 213L508 184Z',palette('#efb65c','#ddd'))
      fill('M463 145L479 142Q510 119 510 150Q535 161 516 178Q509 210 489 191Q460 201 469 174Q449 156 463 145',palette('#ff6664','#ccc'))
      const shade=(path,amount)=>tone(path,'#aa5060','#555',amount)
      const glow=(path,amount)=>tone(path,'#fff9de','#fff',amount)
      layer(neck,palette('#ffdbc0','#eee'),()=>{
        if(study)return neckStudy()
        // The chin blocks the key even with a frontal light.
        shade(`M303 558L472 485L469 554Q${414-35*light} ${691-52*light} 308 ${720-39*light}Z`,.48)
        shade('M311 617L460 506Q393 633 317 670Z',.4)
        shade('M473 479Q451 616 379 724L493 645Z',.17+.3*left)
        shade('M310 622Q350 689 346 773L294 790Z',.31*right)
        glow('M467 565Q451 628 399 681L470 618Z',.26*right)
      })
      layer(face,palette('#ffe1ca','#f5f5f5'),()=>{
        if(study)faceStudy()
        else {
          // Keep both cheek planes anchored to the drawing as the key crosses center.
          shade('M153 286L208 297Q183 364 215 432L234 459Q218 483 216 507Q228 568 283 652L156 609Z',.055+.4*right)
          shade('M305 283L477 354L528 469L440 546Q393 601 289 655Q366 586 377 520Q381 495 362 476Q396 452 401 420Q337 384 305 283',.045+.38*left)
          shade('M391 398Q431 462 400 536Q423 520 436 487L452 423Z M464 426Q481 385 503 409Q485 406 480 428Q505 452 466 480Q480 456 464 426',.34+.19*left)
          // Fringe projection follows the sweep over the far eyebrow.
          shade(`M148 239H461V443Q${377-22*light} 439 ${323-17*light} 367Q${267-14*light} 283 231 346Q${190-12*light} 305 156 387Z`,.39)
          shade('M155 250H461V431Q376 435 310 330Q267 287 231 329Q195 297 161 360Z',.21)
          // Brow ridge, lower lids and the two different planes of the nose.
          shade('M163 412Q210 421 230 445L237 463Q211 434 177 443Z M269 433Q335 393 389 400Q342 409 295 451Z',.25)
          shade('M297 463Q350 463 375 447Q359 468 319 470Z M187 468Q208 477 229 468Q209 484 187 468',.16)
          shade('M271 433L295 444Q253 462 248 517Q250 533 270 542L244 547L225 531Q244 502 241 470Z',.36*left)
          shade('M218 432Q249 455 237 495L226 531L208 541Q229 487 218 432',.4*right)
          shade(`M225 530Q245 546 270 540L${248-13*light} 556Z`,.46)
          glow('M238 517L245 481L246 516L234 530Z M299 477Q337 473 352 468L327 482Z',.47)
          shade('M261 599Q283 604 300 595Q283 613 270 607Z',.38)
          shade('M211 564Q266 647 289 643Q370 617 448 512Q425 609 281 670Z',.26)
          glow('M439 508Q416 583 301 647Q394 581 439 508',.33*left)
        }
        fill('M184 447Q216 442 232 465Q198 485 184 447M298 456Q319 434 376 432Q354 470 298 456',palette('#fffafa','#fff'))
        fill('M327 438Q341 475 362 435ZM202 447Q211 480 226 459Z',palette('#b65c28','#666'))
        fill('M246 575Q292 583 329 568Q290 595 246 575',palette('#bf4246','#666'))
      })
      layer(cloth,palette('#25304a','#767676'),()=>{
        tone('M-20 1100L91 831L99 983L241 744L106 1119L20 1144ZM523 1130Q667 841 731 819L797 1010L684 917L699 957L658 904L629 1000L645 937Z','#070a1b','#151515',.65)
        fill('M104 1120Q196 761 318 655L292 790L476 612L494 603L523 642L333 1120Z',palette('#a51f40','#555'))
        fill('M294 804L490 598L504 627L295 845Z M231 951Q236 757 312 673Q283 765 296 850Z',palette('#fff0d0','#eee'))
        fill('M305 1120L503 633L510 637L319 1120M397 1100Q472 858 560 693L535 786Z',palette('#e7a24e','#ddd'))
        tone('M70 952L105 771L304 685Q160 768 70 952M521 691L553 675L746 799Q626 760 549 822L592 770L477 934Z','#94acd9','#fff',.16)
        tone('M422 1190Q541 780 519 609L884 735V1170Z','#080923','#111',.45*left)
        tone('M0 1140V689L327 616L215 988L336 799L192 1140Z','#080923','#111',.46*right)
        tone('M549 676L770 803Q703 772 663 793L689 776L625 771Z M735 879L769 810L835 1088Z','#abc3f9','#fff',.38*right)
        tone('M105 775L277 698L137 788L146 766L75 896Z','#abc3f9','#fff',.42*left)
      })
      layer(blade,palette('#daeafa','#eee'),()=>{
        fill('M69 1120L829 553L780 675L110 1130Z',palette('#8398b2','#999'))
        fill('M467 740L494 793L537 769L515 705ZM541 717L550 749L557 744L552 707Z','#fff')
      })
    }
    c.globalCompositeOperation='multiply'
    if(stage===1)c.filter='grayscale(1)'
    c.drawImage(ink,0,0)
    c.restore()
  }
})()
