# Serve this directory and print a URL to open.
run port="8765":
    python -u -m http.server {{port}} -d . -b 127.0.0.1
