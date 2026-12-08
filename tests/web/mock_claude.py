# A stand-in for the Anthropic Messages API and Gemini generateContent, for testing the website locally (DEPLOY.md).
import http.server, json
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        n=int(self.headers['content-length']); b=json.loads(self.rfile.read(n))
        if 'generateContent' in self.path:  # Gemini
            assert self.headers['x-goog-api-key']=='test-key' and b['generationConfig']['responseMimeType']=='application/json'
            out=json.dumps({"candidates":[{"content":{"parts":[{"text":'{"action":"none","reply":"mock says hi","model":"gemini"}'}]}}]}).encode()
        else:  # Claude
            assert self.headers['x-api-key']=='test-key'
            txt='```json\n{"action":"none","reply":"mock says hi","model":"%s"}\n```' % b['model']
            out=json.dumps({"content":[{"type":"text","text":txt}]}).encode()
        self.send_response(200); self.send_header('content-type','application/json'); self.send_header('content-length',str(len(out))); self.end_headers(); self.wfile.write(out)
    def log_message(self,*a): pass
http.server.HTTPServer(('127.0.0.1',8799),H).serve_forever()
