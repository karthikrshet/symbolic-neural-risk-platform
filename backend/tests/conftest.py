import os
import tempfile

# Before the app is imported: its own database, and a password that only the tests know.
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["ADMIN_PASSWORD"] = "only-for-tests-1"
os.environ["JWT_SECRET_KEY"] = "only-for-tests-" + "x" * 32
