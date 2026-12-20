"""Check clean starter builds and then run each example with its reference."""
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parent
examples = root / "evaluator"


def run(*args):
    subprocess.run(args, cwd=work, check=True, timeout=240)


with tempfile.TemporaryDirectory() as folder:
    for lang, filename in (("java", "Solution.java"), ("cpp", "solution.hpp"),
                           ("javascript", "Solution.js"), ("python", "solution.py"),
                           ("go", "solution.go")):
        print("Starter:", lang, flush=True)
        work = Path(folder) / lang
        shutil.copytree(root / "public/wallet/v1" / lang, work,
                        ignore=shutil.ignore_patterns("bin", "obj", "build", "*.class",
                                                      "__pycache__", ".pytest_cache"))
        if lang == "java":
            compile_java = ["java", "com.sun.tools.javac.Main", "Wallet.java", filename, "Example.java"]
            run(*compile_java)
        elif lang == "cpp":
            run("cmake", "-S", ".", "-B", "build")
            run("cmake", "--build", "build")
        elif lang == "javascript":
            run("node", "--check", "Solution.js")
        elif lang == "go":
            run("go", "test", "-run", "^$")
        else:
            run("python3", "-c", "from solution import Solution; Solution()")
            run("python3", "-m", "pytest", "--collect-only", "-q")

        source = (examples / "reference/Solution.java" if lang == "java" else
                  examples / lang / ("reference" + Path(filename).suffix))
        shutil.copyfile(source, work / filename)
        if lang == "java":
            run(*compile_java)
            run("java", "Example")
        elif lang == "cpp":
            run("cmake", "--build", "build")
            run("ctest", "--test-dir", "build", "--output-on-failure")
        elif lang == "javascript":
            run("node", "--test", "example.test.mjs")
        elif lang == "go":
            run("go", "test", "-count=1")
        else:
            run("python3", "-m", "pytest", "-q")
print("All starter checks passed")
