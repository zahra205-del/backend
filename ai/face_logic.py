import base64
import hashlib
import math
import os
import re
from time import perf_counter
from typing import Dict, List, Optional, Tuple

try:
    import cv2  # type: ignore
except Exception:
    cv2 = None

try:
    import numpy as np  # type: ignore
except Exception:
    np = None

try:
    from insightface.app import FaceAnalysis  # type: ignore
except Exception:
    FaceAnalysis = None


def _env_bool(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default

    return value.strip().lower() in {"1", "true", "yes", "on"}


def _safe_float(value: object, default: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _normalize(vector: List[float]) -> List[float]:
    if not vector:
        return []

    norm = math.sqrt(sum(value * value for value in vector))
    if norm <= 0:
        return [0.0 for _ in vector]

    return [value / norm for value in vector]


def _cosine_similarity(left: List[float], right: List[float]) -> float:
    size = min(len(left), len(right))
    if size <= 0:
        return -1.0

    dot = 0.0
    for index in range(size):
        dot += left[index] * right[index]

    return max(-1.0, min(1.0, dot))


def _parse_data_url(probe_image: str) -> bytes:
    text = probe_image.strip()
    match = re.match(r"^data:image/\w+;base64,(.+)$", text)

    payload = match.group(1) if match else text
    decoded = base64.b64decode(payload, validate=True)

    if not decoded:
        raise ValueError("empty_image_payload")

    return decoded


class FaceEngine:
    def __init__(self) -> None:
        self.mode = os.getenv("FACE_ENGINE_MODE", "real").strip().lower()
        self.allow_fallback = _env_bool("FACE_ENGINE_ALLOW_FALLBACK", False)

        self.model_name = os.getenv("FACE_MODEL_NAME", "buffalo_l")
        self.model_providers = [
            provider.strip()
            for provider in os.getenv("FACE_MODEL_PROVIDERS", "CPUExecutionProvider").split(",")
            if provider.strip()
        ]
        self.model_ctx_id = int(os.getenv("FACE_MODEL_CTX_ID", "0"))
        self.det_width = int(os.getenv("FACE_DET_WIDTH", "640"))
        self.det_height = int(os.getenv("FACE_DET_HEIGHT", "640"))
        self.min_det_score = float(os.getenv("FACE_MIN_DET_SCORE", "0.5"))

        self.provider = "hash-fallback"
        self._real_ready = False
        self._real_error: Optional[str] = None
        self._face_app = None

        if self.mode == "real":
            self._try_init_real_pipeline()
        elif self.mode not in {"dev", "hash", "fallback"}:
            self.mode = "fallback"

    def health(self) -> Dict[str, object]:
        if self.mode == "real" and self._real_ready:
            status = "ready"
        elif self.allow_fallback:
            status = "degraded"
        else:
            status = "degraded"

        return {
            "status": status,
            "provider": self.provider,
            "mode": self.mode,
            "allow_fallback": self.allow_fallback,
        }

    def extract_embedding(self, probe_image: str) -> Dict[str, object]:
        start = perf_counter()

        if self.mode == "real" and self._real_ready:
            embedding, error = self._extract_real(probe_image)
            if embedding is not None:
                return {
                    "embedding": embedding,
                    "provider": self.provider,
                    "latency_ms": int((perf_counter() - start) * 1000),
                    "error": None,
                }

            if not self.allow_fallback:
                return {
                    "embedding": None,
                    "provider": self.provider,
                    "latency_ms": int((perf_counter() - start) * 1000),
                    "error": error or "extract_failed",
                }

        if self.mode in {"dev", "hash", "fallback"} or self.allow_fallback:
            embedding = self._hash_embedding(probe_image)
            return {
                "embedding": embedding,
                "provider": "hash-fallback",
                "latency_ms": int((perf_counter() - start) * 1000),
                "error": None,
            }

        return {
            "embedding": None,
            "provider": self.provider,
            "latency_ms": int((perf_counter() - start) * 1000),
            "error": self._real_error or "no_face_engine_available",
        }

    def verify(
        self,
        probe_image: str,
        candidates: List[Dict[str, object]],
        threshold: float,
        request_id: Optional[str] = None,
    ) -> Dict[str, object]:
        start = perf_counter()

        if self.mode == "real" and self._real_ready:
            probe_vector, error = self._extract_real(probe_image)
            if probe_vector is None:
                if not self.allow_fallback:
                    return {
                        "matched": False,
                        "user_id": None,
                        "score": None,
                        "threshold": threshold,
                        "provider": self.provider,
                        "request_id": request_id,
                        "candidates_evaluated": len(candidates),
                        "latency_ms": int((perf_counter() - start) * 1000),
                        "error": error or "probe_extract_failed",
                    }
                probe_vector = self._hash_embedding(probe_image)
                provider = "hash-fallback"
            else:
                provider = self.provider
        else:
            probe_vector = self._hash_embedding(probe_image)
            provider = "hash-fallback"

        best_score = -1.0
        best_user_id: Optional[int] = None
        evaluated = 0

        for candidate in candidates:
            user_id = candidate.get("user_id")
            embedding = candidate.get("embedding")

            if not isinstance(user_id, int) or not isinstance(embedding, list):
                continue

            try:
                vector = _normalize([float(value) for value in embedding])
            except (TypeError, ValueError):
                continue

            score = _cosine_similarity(probe_vector, vector)
            evaluated += 1

            if score > best_score:
                best_score = score
                best_user_id = user_id

        matched = best_user_id is not None and best_score >= threshold

        return {
            "matched": matched,
            "user_id": best_user_id if matched else None,
            "score": round(best_score, 6) if best_score >= 0 else None,
            "threshold": float(threshold),
            "provider": provider,
            "request_id": request_id,
            "candidates_evaluated": evaluated,
            "latency_ms": int((perf_counter() - start) * 1000),
            "error": None,
        }

    def _try_init_real_pipeline(self) -> None:
        if FaceAnalysis is None or cv2 is None or np is None:
            self._real_error = "real_dependencies_unavailable"
            if self.allow_fallback:
                self.mode = "fallback"
                self.provider = "hash-fallback"
            return

        try:
            try:
                face_app = FaceAnalysis(name=self.model_name, providers=self.model_providers)
            except TypeError:
                # Some insightface builds do not expose a providers argument on constructor.
                face_app = FaceAnalysis(name=self.model_name)
            face_app.prepare(ctx_id=self.model_ctx_id, det_size=(self.det_width, self.det_height))

            self._face_app = face_app
            self._real_ready = True
            self.provider = f"insightface:{self.model_name}"
        except Exception as exc:
            self._real_error = str(exc)
            self._real_ready = False
            if self.allow_fallback:
                self.mode = "fallback"
                self.provider = "hash-fallback"

    def _extract_real(self, probe_image: str) -> Tuple[Optional[List[float]], Optional[str]]:
        if not self._real_ready or self._face_app is None or cv2 is None or np is None:
            return None, "real_pipeline_not_ready"

        try:
            image_bytes = _parse_data_url(probe_image)
            image_array = np.frombuffer(image_bytes, dtype=np.uint8)
            image_bgr = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

            if image_bgr is None:
                return None, "invalid_image_data"

            faces = self._face_app.get(image_bgr)
            if not faces:
                return None, "no_face_detected"

            ranked = sorted(
                faces,
                key=lambda item: _safe_float(getattr(item, "det_score", 0.0), 0.0),
                reverse=True,
            )

            selected = ranked[0]
            det_score = _safe_float(getattr(selected, "det_score", 0.0), 0.0)
            if det_score < self.min_det_score:
                return None, "face_score_too_low"

            embedding = getattr(selected, "normed_embedding", None)
            if embedding is None:
                embedding = getattr(selected, "embedding", None)

            if embedding is None:
                return None, "embedding_unavailable"

            vector = [float(value) for value in embedding.tolist()]
            return _normalize(vector), None
        except Exception as exc:
            return None, str(exc)

    def _hash_embedding(self, probe_image: str, dimensions: int = 128) -> List[float]:
        seed = hashlib.sha256(probe_image.strip().encode("utf-8")).digest()
        values: List[float] = []
        cursor = seed

        while len(values) < dimensions:
            cursor = hashlib.sha256(cursor).digest()
            for byte in cursor:
                value = (byte / 255.0) * 2.0 - 1.0
                values.append(value)
                if len(values) >= dimensions:
                    break

        return _normalize(values)
