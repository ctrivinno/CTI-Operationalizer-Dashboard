import urllib.request
import sys

def main():
    url = "http://localhost:8000/api/update"
    req = urllib.request.Request(url, method="POST")
    req.add_header("X-API-Token", "change-me")
    try:
        with urllib.request.urlopen(req) as resp:
            body = resp.read().decode("utf-8", errors="ignore")
            print("STATUS", resp.status)
            print("BODY_START")
            print(body)
            print("BODY_END")
    except Exception as e:
        print("ERROR", e)
        sys.exit(1)

if __name__ == "__main__":
    main()
