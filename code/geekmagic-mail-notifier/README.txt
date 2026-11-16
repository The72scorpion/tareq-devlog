Before you start: copy config.example.ini to config.ini and fill that in.
config.ini holds the password and must never be committed.
The mail picture is stored inside mail_notifier.py and written out on the first run.

GeekMagic mail notifier
=======================

What it does
------------
It watches an email inbox from your PC. When there is unread mail, it tells
your GeekMagic display to show a "You've got mail" picture. When the inbox is
clear, it puts the normal face back.

It works with any email provider that allows IMAP. A burner account is the
better choice: the notifier only ever needs to read that one inbox, so if the
password ever leaked, nothing important is exposed.

It only uses the display's normal web interface (the one at its IP address in
a browser). It does not flash firmware and never resets the device.
It runs on your PC and only works while it is running.


What you need
-------------
1. Python 3 on the PC. Check in a terminal:  python --version
   If that fails, install Python from python.org and tick "Add to PATH".
   Nothing else to install.

2. The GeekMagic on the same WiFi, reachable in a browser at its IP.

3. A burner mailbox with IMAP turned on:
   GMX (free):  make an account at gmx.com, then Email > Settings >
                POP3 & IMAP > tick "Enable access to this account via POP3
                and IMAP". Use your normal GMX password.
                Note: GMX turns this off again if it is unused for a long time.
   Gmail:       works too, but needs 2-Step Verification and an app password.
   Avoid Outlook/Hotmail: Microsoft is removing simple password logins.


Set it up
---------
1. Open config.ini in Notepad.
2. Check the ip line matches your display (set to 192.168.1.57).
3. In [mail], fill in the address and password, and check imap_host
   (imap.gmx.com for GMX, imap.gmail.com for Gmail).
4. Save and close.


Try it
------
In a terminal in this folder, in this order:

    python mail_notifier.py probe    checks the device and the mailbox
    python mail_notifier.py test     shows the mail screen 8 seconds, then restores
    python mail_notifier.py run      the real thing (or double click run-notifier.bat)

Send a mail to the burner address and the screen should switch within a minute.
Press Ctrl+C or close the window to stop. It puts the normal face back.


If something does not work
--------------------------
- "cannot reach the device": wrong IP or the display is off the WiFi.
- The mail screen never appears: run "probe" and send the output to Claude.
- "back to normal" shows the wrong face: put the right number in clock_theme.
- Mail login fails: check address, password and imap_host, and that IMAP is
  turned on at the provider.


Keep it private
---------------
config.ini holds the mailbox password. Never upload it, never put it in a
GitHub repo. config.example.ini is the safe copy without a password.
