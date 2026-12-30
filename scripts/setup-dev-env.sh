#!/usr/bin/env bash
set -euo pipefail

# Idempotent developer & AI agent environment setup script for Survive72.
# Installs Node.js 24+, AWS CLI v2.44+, aws-amplify (v3) skill, and npm packages.
# Performs ZERO cloud mutations and requires NO AWS credentials or secrets.

SKIP_NPM=0
FORCE_NPM=0
for arg in "$@"; do
  case "$arg" in
    --skip-npm) SKIP_NPM=1 ;;
    --force-npm) FORCE_NPM=1 ;;
    -h|--help)
      echo "Usage: ./scripts/setup-dev-env.sh [--skip-npm] [--force-npm]"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

version_ge() {
  # Returns 0 if $1 >= $2 (numeric dotted comparison)
  [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -n 1)" = "$2" ]
}

ensure_path_line() {
  local rc_file="$1"
  local line='export PATH="$HOME/.local/bin:$PATH"'
  if [ -f "$rc_file" ] && grep -qF '$HOME/.local/bin' "$rc_file"; then
    return 0
  fi
  touch "$rc_file"
  printf '\n%s\n' "$line" >> "$rc_file"
}

echo "==> [1/4] Checking Node.js >= 24 (minimum 22.12 for Amplify backend SDK)..."
NODE_VER="0.0.0"
NODE_MAJOR=0
if command -v node >/dev/null 2>&1; then
  NODE_VER="$(node -v | sed -E 's/^v([0-9]+\.[0-9]+\.[0-9]+).*/\1/')"
  NODE_MAJOR="${NODE_VER%%.*}"
fi

if [ "$NODE_MAJOR" -lt 24 ]; then
  NVM_SH=""
  for candidate in "${NVM_DIR:-}/nvm.sh" "/opt/nvm/nvm.sh" "$HOME/.nvm/nvm.sh"; do
    if [ -n "$candidate" ] && [ -f "$candidate" ]; then
      NVM_SH="$candidate"
      break
    fi
  done

  if [ -n "$NVM_SH" ]; then
    export NVM_DIR="$(dirname "$NVM_SH")"
    # shellcheck disable=SC1090
    source "$NVM_SH"
    nvm install 24
    nvm alias default 24

    if [ -d "$NVM_DIR/versions/node" ] && [ -w "$NVM_DIR" ]; then
      NODE24_DIR="$(find "$NVM_DIR/versions/node" -maxdepth 1 -type d -name 'v24.*' | sort -V | tail -n 1)"
      if [ -n "$NODE24_DIR" ]; then
        ln -sfn "$NODE24_DIR" "$NVM_DIR/current"
      fi
    fi
  elif version_ge "$NODE_VER" "22.12.0"; then
    echo "    WARN: node v${NODE_VER} detected (Node 24 LTS recommended; Amplify Gen 3 cloud builds run Node 24)."
    for mgr in fnm mise volta; do
      if command -v "$mgr" >/dev/null 2>&1; then
        echo "    TIP: Switch to Node 24 with $mgr (e.g. $mgr install 24) when convenient."
        break
      fi
    done
  else
    echo "ERROR: Node.js >= 22.12.0 is required (Node 24 LTS recommended), and nvm was not found." >&2
    for mgr in fnm mise volta; do
      if command -v "$mgr" >/dev/null 2>&1; then
        echo "Detected $mgr — install Node 24 LTS with it, then re-run this script." >&2
        break
      fi
    done
    echo "Please install Node.js 24 LTS (https://nodejs.org/), then re-run this script." >&2
    exit 1
  fi
fi
echo "    OK: node $(node -v) / npm $(npm -v)"

echo "==> [2/4] Checking AWS CLI >= 2.44.0 (with amplifygen3)..."
AWS_VER="0.0.0"
if command -v aws >/dev/null 2>&1; then
  AWS_VER="$(aws --version 2>&1 | sed -nE 's/^aws-cli\/([0-9]+\.[0-9]+\.[0-9]+).*/\1/p' | head -n 1)"
  AWS_VER="${AWS_VER:-0.0.0}"
fi

HAS_AMPLIFYGEN3=0
if command -v aws >/dev/null 2>&1; then
  AMPLIFY_OUT="$(aws amplifygen3 2>&1 || true)"
  if printf '%s\n' "$AMPLIFY_OUT" | grep -q "Valid choices:"; then
    HAS_AMPLIFYGEN3=1
  fi
fi

if ! version_ge "$AWS_VER" "2.44.0" || [ "$HAS_AMPLIFYGEN3" -eq 0 ]; then
  OS="$(uname -s)"
  ARCH="$(uname -m)"

  if [ "$OS" = "Linux" ]; then
    case "$ARCH" in
      x86_64) AWS_ZIP_URL="https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" ;;
      aarch64|arm64) AWS_ZIP_URL="https://awscli.amazonaws.com/awscli-exe-linux-aarch64.zip" ;;
      *)
        echo "ERROR: Unsupported Linux architecture: $ARCH" >&2
        exit 1
        ;;
    esac

    TMP_DIR="$(mktemp -d)"
    trap 'rm -rf "$TMP_DIR"' EXIT
    mkdir -p "$HOME/.local/bin" "$HOME/.local/aws-cli"
    echo "    Downloading $AWS_ZIP_URL..."
    curl -fsSL "$AWS_ZIP_URL" -o "$TMP_DIR/awscliv2.zip"
    unzip -qo "$TMP_DIR/awscliv2.zip" -d "$TMP_DIR"
    "$TMP_DIR/aws/install" \
      --install-dir "$HOME/.local/aws-cli" \
      --bin-dir "$HOME/.local/bin" \
      --update

    export PATH="$HOME/.local/bin:$PATH"
    ensure_path_line "$HOME/.bashrc"
    ensure_path_line "$HOME/.profile"

    if [ -d "/opt/nvm/current/bin" ] && [ -w "/opt/nvm/current/bin" ]; then
      ln -sfn "$HOME/.local/bin/aws" /opt/nvm/current/bin/aws
      ln -sfn "$HOME/.local/bin/aws_completer" /opt/nvm/current/bin/aws_completer
    fi
  elif [ "$OS" = "Darwin" ]; then
    if command -v brew >/dev/null 2>&1; then
      echo "    Upgrading awscli via Homebrew..."
      brew list awscli >/dev/null 2>&1 && brew upgrade awscli || brew install awscli
    else
      echo "ERROR: On macOS, please install or upgrade AWS CLI v2.44+ from:" >&2
      echo "https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html" >&2
      exit 1
    fi
  else
    echo "ERROR: Unsupported OS: $OS. Install AWS CLI v2.44+ manually." >&2
    exit 1
  fi
fi
echo "    OK: $(aws --version 2>&1)"

echo "==> [3/4] Checking aws-amplify (v3) skill..."
GLOBAL_SKILL="$HOME/.agents/skills/aws-amplify/SKILL.md"
VENDORED_SKILL="$REPO_ROOT/.agents/skills/aws-amplify/SKILL.md"

if [ ! -f "$GLOBAL_SKILL" ]; then
  mkdir -p "$HOME/.agents/skills"
  if aws agent-toolkit add-skill --skill-name aws-amplify --agent gemini-cli --region us-east-1 >/dev/null 2>&1 \
    || aws agent-toolkit add-skill --skill-name aws-amplify --agent universal --region us-east-1 >/dev/null 2>&1; then
    echo "    Installed aws-amplify skill from AWS Agent Toolkit catalog."
  elif [ -f "$VENDORED_SKILL" ]; then
    echo "    Catalog unreachable; copying vendored .agents/skills/aws-amplify/ to $HOME/.agents/skills/aws-amplify"
    cp -R "$REPO_ROOT/.agents/skills/aws-amplify" "$HOME/.agents/skills/aws-amplify"
  else
    echo "ERROR: Could not install aws-amplify skill and no vendored copy found." >&2
    exit 1
  fi
fi

if [ ! -f "$VENDORED_SKILL" ] && [ -f "$GLOBAL_SKILL" ]; then
  mkdir -p "$REPO_ROOT/.agents/skills"
  cp -R "$HOME/.agents/skills/aws-amplify" "$REPO_ROOT/.agents/skills/aws-amplify"
fi
echo "    OK: global=$GLOBAL_SKILL | vendored=$VENDORED_SKILL"

echo "==> [4/4] Checking npm dependencies..."
if [ "$SKIP_NPM" -eq 1 ]; then
  echo "    Skipped (--skip-npm)."
elif [ -f "package-lock.json" ] && { [ ! -d "node_modules" ] || [ "$FORCE_NPM" -eq 1 ]; }; then
  npm ci
  echo "    OK: npm ci completed."
else
  echo "    OK: node_modules already present (pass --force-npm to reinstall)."
fi

echo ""
echo "==> Environment Summary"
echo "    Node.js : $(node -v)"
echo "    npm     : $(npm -v)"
echo "    AWS CLI : $(aws --version 2>&1)"
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  echo "    Docker  : running ($(docker version --format '{{.Server.Version}}' 2>/dev/null || echo 'ok'))"
else
  echo "    Docker  : WARNING - not running (needed for 'aws amplifygen3 local run' and 'local db lint')"
fi
echo "    Skills  : .agents/skills/aws-amplify/SKILL.md, .agents/skills/build-journal/SKILL.md"
echo ""
echo "Ready! Start locally with: aws amplifygen3 local run"
