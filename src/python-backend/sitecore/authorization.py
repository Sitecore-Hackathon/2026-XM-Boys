import os

import requests
from dotenv import load_dotenv

load_dotenv()


def get_authorization_token(client_id=None, client_secret=None):
    token_url = "https://auth.sitecorecloud.io/oauth/token"
    audience = "https://api.sitecorecloud.io"

    client_id = client_id
    client_secret = client_secret

    payload = {
        "client_id": client_id,
        "client_secret": client_secret,
        "grant_type": "client_credentials",
        "audience": audience,
    }

    headers = {
        "Content-Type": "application/x-www-form-urlencoded",
    }

    response = requests.post(token_url, headers=headers, data=payload, timeout=30)
    response.raise_for_status()

    token_data = response.json()
    access_token = token_data.get("access_token")

    if not access_token:
        raise ValueError(f"Token response did not include access_token: {token_data}")

    return access_token
