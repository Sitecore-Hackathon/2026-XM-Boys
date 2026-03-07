

import requests
from flask import Blueprint, jsonify, request
from sitecore.authorization import get_authorization_token
from db.tenant_config import get_tenant_config
from helpers.html import extract_body_html

api_bp = Blueprint("api", __name__)

@api_bp.post("/api/html")
def get_html():
    data = request.get_json()
    page_id = data.get("page_id") if data else None
    url = "https://edge-platform.sitecorecloud.io/stream/ai-agent-api/api/v1/pages/" + page_id + "/html"

   
    tenant_config = get_tenant_config(data.get("tenant_id"))
    token = get_authorization_token(tenant_config.get("clientId"), tenant_config.get("clientSecret"))
    query = {
    "language": "en",
    "version": "1"
    }

    headers = {
    "x-sc-job-id": "job-1234",
    "Authorization": "Bearer " + token
    }

    response = requests.get(url, headers=headers, params=query)

    data = response.json()
    html = data.get("html")
    body_html = extract_body_html(html)
    
    return jsonify(
        {
            "html": body_html,
        }
    )