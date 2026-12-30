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
  const face='M162 413Q159 351 181 317L231 315Q253 262 289 289Q329 359 356 397Q403 433 464 427Q487 362 511 413Q526 464 466 505L444 507Q432 576 378 605Q304 681 279 643L223 579Q188 538 181 470L173 444L161 441Z'
  const neck='M318 643Q413 584 465 491L480 621L317 783Q301 740 318 643Z'
  const cloth='M0 1009Q29 966 26 940L57 899L94 830L107 772L268 703L315 654L321 693L318 779L479 618L470 591L516 613Q535 655 554 675L597 702L641 728L762 803L856 1144H0Z'
  const blade='M25 1126L739 589L829 553L770 628L106 1126Z'
  const tie='M325 148Q362 93 465 144L478 177Q400 145 325 148M511 205Q607 307 699 253Q768 214 831 247L845 293Q786 233 681 276Q597 326 511 205M532 244Q592 325 657 338Q766 348 807 410L779 404L767 429Q750 361 685 352Q591 361 532 244'
  window.drawInkPortrait=(c,{stage,light,rim})=>{
    c.save()
    c.scale(800/895,1000/1120)
    const fill=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
    const palette=(rgb,gray)=>stage===1?gray:rgb
    function layer(d,color,details){
      c.save()
      c.clip(new Path2D(d))
      c.fillStyle=color
      c.fillRect(0,0,895,1120)
      details()
      if(rim){
        c.lineWidth=5
        c.strokeStyle=palette('#ffcf88','#fafafa')
        c.translate(-3*light,2)
        c.stroke(new Path2D(d))
      }
      c.restore()
    }
    if(stage>0){
      layer(hair,palette('#383251','#686571'),()=>{
        fill('M66 485L173 248Q229 329 343 173Q212 310 309 270Q464 404 542 337L571 447Q602 595 811 660L591 751L461 462L309 722L123 670Z',palette('#201c36','#404048'))
        fill('M185 249Q250 192 321 174L284 200Q367 163 450 180Q401 186 367 210L386 190Q330 212 289 240L302 223L229 265L242 245Z M303 253Q382 323 491 332L466 340L512 341L454 368Q365 356 303 253 M534 378Q592 485 624 499L595 478L643 548Q586 509 534 378',palette('#82759b','#aaa'))
      })
      layer(tie,palette('#c62945','#777'),()=>fill('M516 220Q611 310 778 235L681 338L534 306Z',palette('#881334','#444')))
      fill('M245 121L340 132L334 143L246 127ZM506 175L579 169L614 164L621 183L553 190L590 204L586 213L508 184Z',palette('#efb65c','#ddd'))
      fill('M463 145L479 142Q510 119 510 150Q535 161 516 178Q509 210 489 191Q460 201 469 174Q449 156 463 145',palette('#ff6664','#ccc'))
      layer(neck,palette('#e8a488','#aaa'),()=>fill('M325 696L455 533L463 590L419 720Z',palette('#ffdcc2','#eee')))
      layer(face,palette('#ffe3cd','#f9f9f9'),()=>{
        const x=295+light*125
        c.save()
        c.translate(x,0)
        c.scale(light<0?-1:1,1)
        c.globalAlpha=Math.min(1,Math.abs(light)*3)
        fill('M-400 220H25L-43 387L-84 451L-53 491L-86 546L-7 677H-400Z',palette('#dca495','#bbb'))
        c.restore()
        fill('M146 255H495L459 459L375 425L320 357L255 304L228 344L183 337L155 415Z',palette('#ca867d','#999'))
        fill('M181 447L228 465Q198 487 181 447M300 452Q328 434 376 433Q340 481 300 452','#fffafa')
        fill('M329 438Q341 475 362 436ZM202 449Q214 481 226 461Z',palette('#b65c28','#666'))
        fill('M246 575Q292 583 329 568Q290 595 246 575',palette('#bf4246','#666'))
      })
      layer(cloth,palette('#25304a','#767676'),()=>{
        fill('M-20 1100L91 831L99 983L241 744L106 1119L20 1144ZM523 1130Q667 841 731 819L797 1010L684 917L699 957L658 904L629 1000L645 937Z',palette('#14172c','#333'))
        fill('M104 1120Q196 761 318 655L292 790L476 612L494 603L523 642L333 1120Z',palette('#a51f40','#555'))
        fill('M294 804L490 598L504 627L295 845Z M231 951Q236 757 312 673Q283 765 296 850Z',palette('#fff0d0','#eee'))
        fill('M305 1120L503 633L510 637L319 1120M397 1100Q472 858 560 693L535 786Z',palette('#e7a24e','#ddd'))
      })
      layer(blade,palette('#daeafa','#eee'),()=>{
        fill('M69 1120L829 553L780 675L110 1130Z',palette('#8398b2','#999'))
        fill('M467 740L494 793L537 769L515 705ZM541 717L550 749L557 744L552 707Z','#fff')
      })
    }
    c.globalCompositeOperation='multiply'
    c.drawImage(ink,0,0)
    c.restore()
  }
})()
