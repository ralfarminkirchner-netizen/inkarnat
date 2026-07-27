# Deploy

## Local
```bash
python3 server.py
# http://127.0.0.1:8860/
```

## Fly.io (preferred container path)
```bash
export PATH="$HOME/.fly/bin:$PATH"
flyctl auth login
flyctl launch --no-deploy   # if first time; or use existing fly.toml
flyctl deploy
flyctl apps open
```

Health: `https://<app>.fly.dev/api/health`

## Render
1. https://dashboard.render.com/select-repo?type=web  
2. Connect `ralfarminkirchner-netizen/inkarnat`  
3. Runtime: **Python 3**  
4. Build: empty or `pip install -r requirements.txt`  
5. Start: `python server.py`  
6. Env: `INKARNAT_HOST=0.0.0.0`  
7. Health check path: `/api/health`  

Or Blueprint: root `render.yaml` → New → Blueprint.

## Notes
- Server binds `0.0.0.0` when `PORT` / Fly / Render / Railway env is present.
- Bridge scans localhost only — on cloud those ports stay offline (expected).
- Pantheon videos ship in the image (~50MB).
