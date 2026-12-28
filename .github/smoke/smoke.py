"""Walks through the running Compose stack like two hosts and a visitor would. Standard library only."""
import html
import http.cookiejar
import json
import re
import secrets
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = "http://localhost:8088"
QUIZ = {"title": "Smoke", "questions": [{"text": "1+1?", "answers": ["2", "3", "", ""], "correct": [0], "seconds": 20, "fact": None}]}


class LikeABrowser(http.cookiejar.DefaultCookiePolicy):
    """Browsers send Secure cookies to http://localhost, Python does not."""

    def return_ok_secure(self, cookie, request):
        return True


class Visitor:
    def __init__(self):
        self.http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar(LikeABrowser())))

    def open(self, url, method="GET", data=None, headers=None):
        request = urllib.request.Request(urllib.parse.urljoin(BASE, url), method=method, data=data, headers=headers or {})
        try:
            response = self.http.open(request, timeout=20)
        except urllib.error.HTTPError as error:
            response = error
        return response.getcode(), response.read().decode(errors="replace"), response.geturl()

    def api(self, method, path, body=None):
        headers = {"X-Requested-With": "JavaScript", "Content-Type": "application/json"}
        status, text, _ = self.open("/api" + path, method, json.dumps(body).encode() if body else None, headers)
        return status, json.loads(text) if status < 300 and text else None

    def register(self):
        name, password = self.name, self.password = "u" + secrets.token_hex(4), secrets.token_hex(10)
        _, page, url = self.open("/api/auth/login?prompt=create")
        action = html.unescape(re.search(r'<form[^>]*action="([^"]+)"', page).group(1))
        form = {"username": name, "email": name + "@example.test", "password": password, "password-confirm": password}
        _, _, landed = self.open(urllib.parse.urljoin(url, action), "POST", urllib.parse.urlencode(form).encode())
        check("registering leads to the quizzes", landed, BASE + "/quizzes")
        check("the session belongs to the new user", self.api("GET", "/me"), (200, {"username": name}))

    def login(self):
        _, page, url = self.open("/api/auth/login")
        action = html.unescape(re.search(r'<form[^>]*action="([^"]+)"', page).group(1))
        form = {"username": self.name, "password": self.password}
        return self.open(urllib.parse.urljoin(url, action), "POST", urllib.parse.urlencode(form).encode())


def check(what, got, wanted):
    if got != wanted:
        sys.exit(f"FAILED {what}: expected {wanted}, got {got}")
    print("ok    ", what)


visitor, alice, bob = Visitor(), Visitor(), Visitor()
check("the frontend is served", "<title>Blurtzy</title>" in visitor.open("/")[1], True)
for page in ("/", "/quizzes"):
    with urllib.request.urlopen(BASE + page, timeout=20) as response:
        check(f"browsers ask for a new {page}", response.headers.get_all("Cache-Control"), ["no-cache"])
check("visitors have no quizzes", visitor.api("GET", "/quizzes")[0], 499)
for private in ("/auth/admin/", "/auth/admin/realms", "/auth/metrics", "/q/health"):
    check(f"{private} is not public", visitor.open(private)[0], 404)

request = urllib.request.Request(BASE + "/mcp", data=b"{}", headers={"Content-Type": "application/json"})
try:
    urllib.request.urlopen(request, timeout=20)
    sys.exit("FAILED: /mcp answers without a token")
except urllib.error.HTTPError as error:
    pointer = re.search('resource_metadata="([^"]+)"', error.headers.get("WWW-Authenticate", ""))
    check("assistants must sign in", (error.code, bool(pointer)), (401, True))
resource = json.loads(visitor.open(pointer.group(1))[1])
check("assistants learn where", resource, {"resource": BASE + "/mcp", "authorization_servers": [BASE + "/auth/realms/blurtzy"],
                                           "scopes_supported": ["openid"]})
sign_in = json.loads(visitor.open(resource["authorization_servers"][0] + "/.well-known/openid-configuration")[1])
check("assistants need no registration", sign_in.get("client_id_metadata_document_supported"), True)

alice.register()
bob.register()
status, quiz = alice.api("POST", "/quizzes", QUIZ)
check("a quiz is saved", status, 201)
path = f"/quizzes/{quiz['id']}"
check("its owner sees it", len(alice.api("GET", "/quizzes")[1]), 1)
check("nobody else does", bob.api("GET", "/quizzes"), (200, []))
check("nobody else can read it", bob.api("GET", path)[0], 404)
check("nobody else can delete it", bob.api("DELETE", path)[0], 404)
status, room = alice.api("POST", "/games", {"quizId": quiz["id"]})
check("a room opens", (status, room["joinBase"]), (201, BASE))
check("players find it without an account", visitor.api("GET", "/games/" + room["code"]), (200, {"exists": True}))
check("bob has a quiz too", bob.api("POST", "/quizzes", QUIZ)[0], 201)
check("bob deletes his account", bob.api("DELETE", "/me")[0], 204)
check("logging out then leads home", bob.open("/api/auth/logout")[2].split("?")[0], BASE + "/")
check("his session is over", bob.api("GET", "/me")[0], 499)
check("his login no longer works", "kc-form-login" in bob.login()[1], True)
check("alice keeps her quiz", len(alice.api("GET", "/quizzes")[1]), 1)
alice.open("/api/auth/logout")
check("logging out ends the session", alice.api("GET", "/me")[0], 499)
