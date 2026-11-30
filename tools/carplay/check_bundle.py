"""Reject a native package that cannot send words to the CarPlay widget.
Usage: python3 tools/carplay/check_bundle.py /path/to/Minest.app
Reads only the signed bundle, never device/user playlist data.
"""
import pathlib
import plistlib
import subprocess
import sys

app = pathlib.Path(sys.argv[1]).resolve()
widget = app / 'PlugIns/MinestWidget.appex'

def check(condition, message):
    if not condition:
        raise SystemExit('FAIL: ' + message)
    print('PASS: ' + message)

def bundle_info(bundle):
    return plistlib.loads((bundle / 'Info.plist').read_bytes())

def binary_strings(bundle):
    info = bundle_info(bundle)
    executable = bundle / info['CFBundleExecutable']
    debug = executable.with_name(executable.name + '.debug.dylib')
    return subprocess.check_output(['strings', str(debug if debug.exists() else executable)]).decode(errors='replace')

def entitlements(bundle):
    output = subprocess.check_output(['codesign', '-d', '--entitlements', ':-', str(bundle)], stderr=subprocess.DEVNULL)
    return plistlib.loads(output)

check(widget.is_dir(), 'widget extension embedded')
app_info, widget_info = bundle_info(app), bundle_info(widget)
for key in ['CFBundleShortVersionString', 'CFBundleVersion']:
    a, w = app_info.get(key), widget_info.get(key)
    check(isinstance(a, str) and bool(a.strip()) and a == w, f'{key}: app={a} widget={w}')
main_strings = binary_strings(app)
widget_strings = binary_strings(widget)
for symbol in ['carFlashStart', 'carFlashState', 'CarFlashController', 'minest.carflash.playlist.v1']:
    check(symbol in main_strings, 'app contains ' + symbol)
for symbol in ['MinestCarFlashWidget', 'minest.carflash.playlist.v1']:
    check(symbol in widget_strings, 'widget contains ' + symbol)
for bundle in [app, widget]:
    check('group.com.zouminmin.minest' in entitlements(bundle).get('com.apple.security.application-groups', []), bundle.name + ' signed for the shared playlist App Group')
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)], check=True)
print('PASS: complete bundle signature verified')
