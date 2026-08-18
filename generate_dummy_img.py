import base64
# 1x1 transparent PNG base64
png_b64 = b"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
with open("d:\\HR\\dummy.png", "wb") as fh:
    fh.write(base64.b64decode(png_b64))
print("Created dummy.png")
