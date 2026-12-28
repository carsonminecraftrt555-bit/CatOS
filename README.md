# CatOS

On this page i will release smaller parts of catOS such as the kernel or .capp's (catOS apps)
a capp is a json with html, css and js inside. this is valid capp:

A{
  "format": "capp",
  "name": "CappCheck",
  "id": "cappcheck",
  "version": "1.0.0",
  "developer": "Rogue Cat Labs",
  "icon": "🧪",
  "description": "A diagnostic app for testing CatOS .capp installation, HTML rendering, JavaScript interaction and local storage.",
  "system": false,
  "permissions": [],
  "metadata": {
    "homepage": "CatOS",
    "created": "2026-12-27",
    "category": "Testing"
  },
  "files": {
    "app.html": "<!DOCTYPE html>\n<html>\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>CappCheck</title>\n<style>\n*{box-sizing:border-box}\nbody{margin:0;padding:18px;font-family:\"Comic Sans MS\",cursive,sans-serif;color:#402044;background:linear-gradient(145deg,#fff5fb,#f3d5ed)}\nmain{max-width:520px;margin:auto;background:#ffffffd9;border:1px solid #edc3df;border-radius:22px;padding:20px;box-shadow:0 8px 24px #8b4b7820}\nh2{margin:5px 0}.sub{opacity:.7;font-size:13px}.row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #f0d9e9}\nbutton{font:inherit;border:0;border-radius:12px;padding:10px 14px;background:#e9a4d0;color:#401b3d;cursor:pointer}\n#result{font-weight:bold}.ok{color:#16834a}.bad{color:#b3264b}\n</style>\n</head>\n<body>\n<main>\n  <div style=\"font-size:42px\">🧪🐾</div>\n  <p class=\"sub\">A small diagnostic app for testing the CatOS .capp installer.</p>\n  <div class=\"row\"><span>HTML loaded</span><strong class=\"ok\">PASS</strong></div>\n  <div class=\"row\"><span>CSS loaded</span><strong class=\"ok\">PASS</strong></div>\n  <div class=\"row\"><span>JavaScript running</span><strong id=\"js\" class=\"ok\">PASS</strong></div>\n  <div class=\"row\"><span>Button interaction</span><strong id=\"button-status\">Not tested</strong></div>\n  <div class=\"row\"><span>Local storage</span><strong id=\"storage-status\">Not tested</strong></div>\n  <p>Button clicks: <strong id=\"clicks\">0</strong></p>\n  <button id=\"test-button\">Test interaction</button>\n  <button id=\"storage-button\">Test storage</button>\n  <p id=\"result\" aria-live=\"polite\">Ready to run tests.</p>\n  <p class=\"sub\">No special permissions required. This app does not request root access.</p>\n</main>\n<script>\nlet clicks=0;\nconst $=id=>document.getElementById(id);\n$(\"test-button\").addEventListener(\"click\",()=>{\n  clicks++;\n  $(\"clicks\").textContent=clicks;\n  $(\"button-status\").textContent=\"PASS\";\n  $(\"button-status\").className=\"ok\";\n  $(\"result\").textContent=\"Button interaction works.\";\n  $(\"result\").className=\"ok\";\n});\n$(\"storage-button\").addEventListener(\"click\",()=>{\n  try{\n    const key=\"cappcheck-test\";\n    localStorage.setItem(key,\"CatOS .capp storage works\");\n    const value=localStorage.getItem(key);\n    if(value===\"CatOS .capp storage works\"){\n      $(\"storage-status\").textContent=\"PASS\";\n      $(\"storage-status\").className=\"ok\";\n      $(\"result\").textContent=\"Local storage read/write works.\";\n      $(\"result\").className=\"ok\";\n    }else{throw new Error(\"Read-back did not match\");}\n  }catch(error){\n    $(\"storage-status\").textContent=\"FAIL\";\n    $(\"storage-status\").className=\"bad\";\n    $(\"result\").textContent=\"Storage unavailable: \"+error.message;\n    $(\"result\").className=\"bad\";\n  }\n});\n</script>\n</body>\n</html>"
  }
}

You may use this template to make any .capp you want, i do not mind if you share them or not.
i did remove one part of the capp code as it was messing with markdown.
