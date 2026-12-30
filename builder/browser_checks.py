"""Mode-specific interactions for the common browser replay."""
import json
from pathlib import Path


class BrowserChecks:
    orbit_button = 'left'

    def prepare_capture(self, page):
        return False

    def restore_capture(self, page, restore):
        pass

    def desktop(self, page):
        pass

    def mobile(self, page):
        pass

    def finish(self, page, renderer):
        pass


class CrowChecks(BrowserChecks):
    def prepare_capture(self, page):
        # Frame width is defined for the chase view only.
        restore = page.evaluate('game.state().eyes')
        if restore:
            page.keyboard.press('v')
        return restore

    def restore_capture(self, page, restore):
        if restore:
            page.keyboard.press('v')
            page.evaluate('game.draw()')

    def desktop(self, page):
        if not page.evaluate('game.state().eyes'):
            page.keyboard.press('v')
        page.evaluate('game.draw()')
        page.screenshot(path='eyes.jpg',quality=94)
        if not page.evaluate('game.state().eyes'):
            raise RuntimeError('eye view failed')
        page.keyboard.press('v')

    def mobile(self, page):
        page.locator('[aria-label=v]').tap()
        if not page.evaluate('game.state().eyes'):
            raise RuntimeError('mobile view switch failed')

    def finish(self, page, renderer):
        page.locator('summary').click()
        page.locator('#cruise').fill('22')
        with page.expect_download(timeout=5000) as download:
            page.locator('details button').click()
        download.value.save_as('custom.json')
        if json.loads(Path('custom.json').read_text())['animal']['cruise'] != 22:
            raise RuntimeError('tuning export failed')


class ArenaChecks(BrowserChecks):
    orbit_button = 'right'

    def finish(self, page, renderer):
        def switch_camera(top, tag):
            before = page.evaluate('game.state()')
            original = page.evaluate('surface.toDataURL()')
            page.locator('#switch').tap()
            if (page.evaluate('game.view().top') != top
                    or page.evaluate('game.state()') != before
                    or page.evaluate('surface.toDataURL()') == original):
                raise RuntimeError('camera toggle failed: '+tag)
            page.screenshot(path=tag+'.jpg')
        page.locator('#attack').tap(timeout=3000)
        page.evaluate('game.tick(.19);game.draw()')
        if not page.evaluate('game.state().blade>0 && game.state().auto===0'):
            raise RuntimeError('tap attack failed')
        page.screenshot(path='blade.jpg')
        page.evaluate("game.key('r',true);game.draw()")
        switch_camera(True,'top-ready')
        switch_camera(False,'chase-ready')
        page.locator('[aria-label=f]').tap()
        page.evaluate("for(let i=0;i<9;i++)game.tick(1/60);game.draw()")
        if page.evaluate('game.state().manual') < 1:
            raise RuntimeError('touch dash failed')
        switch_camera(True,'top-dash')
        switch_camera(False,'chase-dash')
        page.set_viewport_size({'width':844,'height':390})
        page.evaluate('game.draw()')
        page.screenshot(path='landscape.jpg')
        if renderer=='webgl2' and page.evaluate("surface.getContext('webgl2').getError()"):
            raise RuntimeError('arena WebGL error')
        page.evaluate('''()=>{
          game.key('r',true);game.key('Enter',true)
          for(let i=0;i<8000&&!game.data.open;i++){
            if(game.data.phase==='upgrade')game.choose(0)
            game.move(Math.cos(i/80),Math.sin(i/80));game.tick(1/60)
          }
          game.draw()
        }''')
        if not page.locator('#camp').is_visible():
            raise RuntimeError('missing rest camp')
        if page.evaluate('game.data.army.losses.length') != 0:
            raise RuntimeError('unexpected casualties on the contact replay')
        page.screenshot(path='survivors.jpg')
        # Isolate repeated boss blasts so the paid recovery path remains covered.
        page.locator('#depart').tap(timeout=3000)
        page.evaluate('''()=>{
          game.key('r',true);game.key('Enter',true)
          const s=game.data,boss=s.units[0]
          Object.assign(boss,{boss:true,x:0,z:0,hp:100,maxHp:100})
          s.units=[boss];s.wave=s.room.waves.length
          game.tick(.9);game.draw()
        }''')
        page.screenshot(path='boss-warning.jpg')
        page.evaluate('''()=>{
          game.tick(5.4)
          game.data.units[0].hp=1;game.key('j',true)
          game.tick(.6);game.draw()
        }''')
        page.screenshot(path='recover.jpg')
        before = page.evaluate('game.data.army.gold')
        if page.evaluate('game.data.army.losses.length') != 3:
            raise RuntimeError('expected loss of the starting squad')
        page.locator('[data-do=all]').tap(timeout=3000)
        if not page.evaluate('''gold=>{
          const a=game.data.army
          return a.gold===gold-100 && a.losses.length===0 && a.count().join()==='2,1,0,0,0,0'
        }''',before):
            raise RuntimeError('incorrect replacement price or roster')
        page.locator('#depart').tap(timeout=3000)
        if page.locator('#atlas .place:enabled').count()!=2:
            raise RuntimeError('missing expedition fork')
        page.locator('#atlasClose').tap(timeout=3000)
        page.locator('#atlasOpen').tap(timeout=3000)
        page.locator('#atlas .place').nth(2).tap(timeout=3000)
        page.evaluate('game.tick(.7);game.draw()')
        page.screenshot(path='route.jpg')
        if page.evaluate('game.state().stage')!=0:
            raise RuntimeError('skipped route transition')
        page.evaluate('game.tick(1.5);game.draw()')
        if page.evaluate('game.state().stage')!=2 or page.locator('#atlas').is_visible():
            raise RuntimeError('bridge arrival failed')


def checks_for(mode):
    return {'arena': ArenaChecks, 'crow': CrowChecks}.get(mode, BrowserChecks)()
