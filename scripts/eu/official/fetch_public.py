"""Bound transient failures on idempotent public register and publication GETs."""
import time
from urllib.parse import urlsplit

import requests


def fetch_public(url, *, session=None, params=None, expected=(200,), connect=8):
    """Retry one transient failure. Never retry content checks or follow redirects."""
    get = session.get if session is not None else requests.get
    host = urlsplit(url).hostname
    for attempt in range(2):
        try:
            response = get(url, params=params, timeout=(connect, 24), allow_redirects=False)
        except requests.exceptions.SSLError:
            raise
        except (requests.Timeout, requests.ConnectionError, requests.exceptions.ChunkedEncodingError) as error:
            if attempt:
                raise RuntimeError(f"{host}: {type(error).__name__} after 2 attempts ({url[:150]})") from error
        else:
            status = response.status_code
            if status in expected:
                return response
            if attempt or status not in (408, 500, 502, 503, 504) or "Retry-After" in response.headers:
                raise ValueError(f"{host}: HTTP {status} on attempt {attempt + 1} ({url[:150]})")
        time.sleep(2)
