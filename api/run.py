"""Start the admin API: python run.py   (or .venv/bin/python run.py)"""
import uvicorn

if __name__ == "__main__":
    # No access log: the OAuth callback URL carries the login code.
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True, access_log=False)
