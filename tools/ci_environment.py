"""Fail closed on actual browser and WebGL readiness, independent of cache hits."""
import sys


def browser():
    from playwright.sync_api import sync_playwright

    with sync_playwright() as pw:
        with pw.chromium.launch() as instance:
            page = instance.new_page()
            page.set_content('<canvas id="probe" width="8" height="8"></canvas>')
            ready = page.evaluate("""() => {
                const gl = document.getElementById('probe').getContext('webgl2');
                if (!gl || gl.isContextLost()) return false;
                gl.clearColor(1, 0, 0, 1);
                gl.clear(gl.COLOR_BUFFER_BIT);
                const pixel = new Uint8Array(4);
                gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
                return pixel[0] === 255 && pixel[3] === 255 && gl.getError() === gl.NO_ERROR;
            }""")
            if not ready:
                raise RuntimeError('Chromium WebGL2 render/readback failed')
            print('CI_ENV Chromium ' + instance.version + ' WebGL2 PASS')


if __name__ == '__main__':
    if sys.argv[1:] != ['browser']:
        raise SystemExit('usage: python -m tools.ci_environment browser')
    browser()
