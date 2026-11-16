#!/usr/bin/env python3
"""
GeekMagic mail notifier.

Watches an email inbox (any provider with IMAP, for example a burner
GMX or Gmail account) and, when you have unread mail, tells a GeekMagic
smart display to show a "You've got mail" picture. When the inbox is clear
again, it switches the display back to whatever it was showing before.

It talks to the display over the plain web interface the device already has,
the same one you reach in a browser at its IP address. It never flashes
firmware and never sends a reset. The worst it can do is upload a small
picture and change which screen is shown, which is exactly what the device
is built to allow.

Everything here is the Python standard library, so once Python is installed
there is nothing to pip install.

Usage (from a terminal, in this folder):
    python mail_notifier.py probe    check the device and print what it is
    python mail_notifier.py test     show the mail screen for 8 seconds, then restore
    python mail_notifier.py run      watch the inbox and update the screen (the real thing)

Settings live in config.ini next to this file.
"""

import base64
import configparser
import email.utils
import imaplib
import io
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
HTTP_TIMEOUT = 8          # seconds to wait on the device before giving up
UPLOAD_NAME = "mail.jpg"  # the file name the picture gets on the device


# ---------------------------------------------------------------- picture
# The "You've got mail" picture (240 x 240 JPEG), stored inside the script so
# the program is one self contained file. If mail.jpg is missing next to the
# script, it is written out from here on the first run.
MAIL_JPG_B64 = """
/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsK
CwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQU
FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCADwAPADASIA
AhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQA
AAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3
ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWm
p6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEA
AwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSEx
BhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElK
U1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3
uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8qqKK
KACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoooo
AKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigA
ooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACi
iigAooooAKKKKACiiigAooooAKKK+/v+CP8A8C/D/wAR/ix4p8b69b2+pP4LhtG02xuYS6peXDym
O6B3Y3RLbOFDK3zSq4KtGpoA8P8ADH/BOr9ovxdodtq1j8ML+C1uN2yPVLy0sLgbWKnfBcSpKnKn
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
"""


def ensure_image():
    path = os.path.join(HERE, UPLOAD_NAME)
    if not os.path.exists(path):
        with open(path, "wb") as fh:
            fh.write(base64.b64decode("".join(MAIL_JPG_B64.split())))
    return path


# ---------------------------------------------------------------- config

def load_config():
    cfg = configparser.ConfigParser()
    path = os.path.join(HERE, "config.ini")
    if not cfg.read(path):
        sys.exit("Could not find config.ini next to this script. Edit it first.")
    try:
        d = cfg["device"]
        # The [mail] section works with any provider that allows IMAP.
        # An older config with a [gmail] section still works too.
        if cfg.has_section("mail"):
            m = cfg["mail"]
            host = m.get("imap_host", "").strip()
            port = int(m.get("imap_port", "993"))
            password = m["password"]
        else:
            m = cfg["gmail"]
            host, port = "imap.gmail.com", 993
            password = m["app_password"]
        s = {
            "ip": d["ip"].strip(),
            "clock_theme": d.get("clock_theme", "").strip(),
            "display_path": d.get("display_path", "/image/" + UPLOAD_NAME).strip(),
            "imap_host": host,
            "imap_port": port,
            "email": m["address"].strip(),
            "password": password.strip().replace(" ", "") if "gmail" in host else password.strip(),
            "poll": int(m.get("poll_seconds", "60")),
        }
    except KeyError as e:
        sys.exit("config.ini is missing the setting: %s" % e)
    if not s["ip"]:
        sys.exit("Put the device IP in config.ini first (the ip line).")
    if not s["imap_host"]:
        sys.exit("Put your mail provider's IMAP server in config.ini (the imap_host line).")
    if "FILL" in s["password"] or not s["password"]:
        sys.exit("Put the mailbox password in config.ini first (the password line).")
    return s


# ---------------------------------------------------------------- device HTTP

def device_get(ip, path):
    """GET a path on the device. Returns (status_code, body_bytes)."""
    url = "http://%s%s" % (ip, path)
    try:
        with urllib.request.urlopen(url, timeout=HTTP_TIMEOUT) as r:
            return r.getcode(), r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except Exception as e:
        raise RuntimeError("cannot reach the device at %s (%s)" % (ip, e))


def device_json(ip, path):
    code, body = device_get(ip, path)
    if code != 200:
        return None
    try:
        return json.loads(body.decode("utf-8", "ignore"))
    except ValueError:
        return None


def file_is_on_device(ip, name):
    """Ask the device for its image list and see if our file is there."""
    try:
        code, body = device_get(ip, "/filelist?dir=/image/")
    except RuntimeError:
        return False
    return code == 200 and name.encode() in body


def upload_image(ip, local_file, name):
    """
    Upload the picture to the device.

    The device expects a normal multipart form upload, but different firmware
    versions name the file field differently. Rather than guess, we try the
    known names one by one and check the device's own file list after each
    try. The first one that makes the file appear is the right one.
    """
    with open(local_file, "rb") as fh:
        data = fh.read()

    if file_is_on_device(ip, name):
        return "file"  # already uploaded on an earlier run

    for field in ("file", "data", "upload", "image", name):
        body, content_type = _multipart(field, name, data)
        req = urllib.request.Request(
            "http://%s/doUpload?dir=/image/" % ip, data=body,
            headers={"Content-Type": content_type})
        try:
            urllib.request.urlopen(req, timeout=HTTP_TIMEOUT).read()
        except Exception:
            pass
        time.sleep(0.4)
        if file_is_on_device(ip, name):
            return field
    raise RuntimeError(
        "upload did not take. The device accepted the request but the file "
        "never showed up in its list. Run 'probe' and send me the output.")


def _multipart(field, filename, data):
    """Build a multipart/form-data body by hand (no third party library)."""
    boundary = "----geekmail%d" % int(time.time())
    out = io.BytesIO()
    w = lambda t: out.write(t if isinstance(t, bytes) else t.encode())
    w("--%s\r\n" % boundary)
    w('Content-Disposition: form-data; name="%s"; filename="%s"\r\n'
      % (field, filename))
    w("Content-Type: image/jpeg\r\n\r\n")
    w(data)
    w("\r\n--%s--\r\n" % boundary)
    return out.getvalue(), "multipart/form-data; boundary=%s" % boundary


def read_current_theme(ip, fallback):
    """
    Read whatever face the device is showing now (clock, weather, ...), so we
    can put it back later. If we cannot read it, use the value from config.
    """
    info = device_json(ip, "/app.json") or {}
    for key in ("theme", "mode", "face"):
        if key in info:
            try:
                return str(int(info[key]))
            except (ValueError, TypeError):
                return str(info[key])
    return fallback or "0"


def show_mail(s):
    device_get(s["ip"], "/set?img=%s" % urllib.parse.quote(s["display_path"]))


def show_normal(s, theme):
    device_get(s["ip"], "/set?theme=%s" % urllib.parse.quote(str(theme)))


# ---------------------------------------------------------------- gmail

def unread_count(s):
    """Number of unread messages in the inbox, over IMAP with encryption."""
    ctx = ssl.create_default_context()
    m = imaplib.IMAP4_SSL(s["imap_host"], s["imap_port"], ssl_context=ctx)
    try:
        m.login(s["email"], s["password"])
        m.select("INBOX", readonly=True)
        typ, data = m.search(None, "UNSEEN")
        if typ != "OK":
            return 0
        ids = data[0].split()
        return len(ids)
    finally:
        try:
            m.logout()
        except Exception:
            pass


# ---------------------------------------------------------------- commands

def cmd_probe(s):
    print("Device at %s" % s["ip"])
    v = device_json(s["ip"], "/v.json")
    print("  version info :", v if v else "(no answer, is the IP right and the device on?)")
    print("  current face :", read_current_theme(s["ip"], s["clock_theme"]))
    space = device_json(s["ip"], "/space.json")
    print("  storage      :", space if space else "(not reported)")
    print("Uploading the mail picture to check the upload works ...")
    field = upload_image(s["ip"], ensure_image(), UPLOAD_NAME)
    print("  upload OK, the device accepts the field name:", field)
    print("Mailbox (%s):" % s["imap_host"])
    try:
        n = unread_count(s)
        print("  login OK, unread in inbox:", n)
    except Exception as e:
        print("  mail login FAILED:", e)
        print("  Check the address, password and imap_host in config.ini.")


def cmd_test(s):
    theme = read_current_theme(s["ip"], s["clock_theme"])
    print("Current face is %s. Uploading the picture ..." % theme)
    upload_image(s["ip"], ensure_image(), UPLOAD_NAME)
    print("Showing the mail screen for 8 seconds ...")
    show_mail(s)
    time.sleep(8)
    print("Restoring face %s ..." % theme)
    show_normal(s, theme)
    print("Done. If the screen changed and changed back, it works.")


def cmd_run(s):
    normal = read_current_theme(s["ip"], s["clock_theme"])
    print("Normal face is %s. Uploading the mail picture once ..." % normal)
    upload_image(s["ip"], ensure_image(), UPLOAD_NAME)
    print("Watching %s every %d seconds. Press Ctrl+C to stop." % (s["email"], s["poll"]))
    showing_mail = None   # None means we have not set the screen yet
    while True:
        try:
            n = unread_count(s)
        except Exception as e:
            print(time.strftime("%H:%M"), "mail error:", e, "(will retry)")
            time.sleep(s["poll"])
            continue
        want_mail = n > 0
        if want_mail != showing_mail:
            try:
                if want_mail:
                    show_mail(s)
                    print(time.strftime("%H:%M"), "%d unread -> showing mail" % n)
                else:
                    show_normal(s, normal)
                    print(time.strftime("%H:%M"), "inbox clear -> back to normal")
                showing_mail = want_mail
            except Exception as e:
                print(time.strftime("%H:%M"), "device error:", e, "(will retry)")
        time.sleep(s["poll"])


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "run"
    s = load_config()
    try:
        if cmd == "probe":
            cmd_probe(s)
        elif cmd == "test":
            cmd_test(s)
        elif cmd == "run":
            cmd_run(s)
        else:
            print(__doc__)
    except KeyboardInterrupt:
        print("\nStopping. Putting the normal face back ...")
        try:
            show_normal(s, read_current_theme(s["ip"], s["clock_theme"]))
        except Exception:
            pass
    except RuntimeError as e:
        sys.exit("Error: %s" % e)


if __name__ == "__main__":
    main()
