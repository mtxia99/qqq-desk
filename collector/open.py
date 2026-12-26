"""用 DESK_KEY 解开 code.bin，得到同一文件夹里的脚本。"""

import gzip
import hashlib
import json
import os
from pathlib import Path

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

code, here = os.environ.get("DESK_KEY", "").strip(), Path(__file__).parent
if len(code) < 32:
    raise SystemExit("还没有设置 DESK_KEY。请到 Settings → Secrets and variables → Actions 添加。")
b = (here / "code.bin").read_bytes()
try:
    files = json.loads(gzip.decompress(AESGCM(hashlib.sha256(code.encode()).digest()).decrypt(b[:12], b[12:], None)))
except InvalidTag:
    raise SystemExit("DESK_KEY 和打包时的数据码不一致") from None
for name, text in files.items():
    (here / Path(name).name).write_text(text, encoding="utf-8")
