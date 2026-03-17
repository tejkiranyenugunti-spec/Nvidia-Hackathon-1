import httpx
import os

NVIDIA_ASR_URL = "https://integrate.api.nvidia.com/v1/audio/transcriptions"
ASR_MODEL = "nvidia/nemotron-asr-streaming"


async def transcribe_audio(audio_bytes: bytes, language: str = "en") -> str:
    """Transcribe user voice input using NVIDIA nemotron-asr-streaming."""
    api_key = os.getenv("NVIDIA_NIM_API_KEY")
    if not api_key:
        return ""

    headers = {
        "Authorization": f"Bearer {api_key}",
    }

    files = {
        "file": ("audio.wav", audio_bytes, "audio/wav"),
    }
    data = {
        "model": ASR_MODEL,
        "language": language,
        "response_format": "json",
    }

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                NVIDIA_ASR_URL,
                headers=headers,
                files=files,
                data=data,
            )
            response.raise_for_status()
            result = response.json()
            return result.get("text", "")
    except Exception:
        return ""
