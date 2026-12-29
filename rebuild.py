"""Local development build using the same installer as the GUI."""
import subprocess
from pathlib import Path
root = Path(__file__).resolve().parent
installer = root / "dist/探源Hub安装助手.app"
if not installer.exists():
    subprocess.run(["/bin/bash", root / "installer/build.sh"], check=True)
subprocess.run(["/bin/bash", installer / "Contents/Resources/install.sh", root / "build"], check=True)
