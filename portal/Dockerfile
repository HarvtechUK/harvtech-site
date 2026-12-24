# Container image for the FastAPI portal.
#
# Built and pushed to Azure Container Registry by .github/workflows/portal.yml,
# then run on Azure Container Apps. Kept deliberately simple and readable.

# The digest after the @ fixes the exact image, so a build never changes by
# surprise. Dependabot raises a pull request when a newer one is published,
# which is how operating system security fixes reach the portal.
FROM python:3.13-slim@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f

# PYTHONDONTWRITEBYTECODE: don't litter .pyc files in the container.
# PYTHONUNBUFFERED: send stdout/stderr straight through (unbuffered), so
# log lines reach Container Apps / Log Analytics immediately.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install dependencies FIRST, in their own layer. Docker caches layers,
# and requirements.txt changes far less often than the app code — so most
# rebuilds skip the (slow) pip install and reuse the cached layer.
# requirements.txt lists a hash for every package, so pip refuses a
# download that doesn't match. pip then removes itself: the running app
# never uses it, and it carries its own copies of other packages that
# would need patching too.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && pip uninstall --yes --root-user-action=ignore pip

# Then copy the application package.
COPY app ./app

# Run as a non-root user — if the app is ever compromised, the attacker
# isn't root inside the container. Create a fixed-uid user and switch to it.
RUN useradd --create-home --uid 10001 appuser
USER appuser

# Document the port the app listens on (Container Apps routes to it).
EXPOSE 8000

# Start uvicorn. --host 0.0.0.0 binds all interfaces so traffic from
# outside the container reaches the app (127.0.0.1 would only be reachable
# from inside). No --reload here: that's a development-only convenience.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
