"""
NariSafe Bangladesh — Compliant News Signal Pipeline (Python)
---------------------------------------------------------------------------
Ethical & Legal Guardrails:
1. Never scrapes any website without checking robots.txt AND an explicit
   `terms_approved=True` source permission entry.
2. Never converts a news article directly into a verified crime record;
   all emitted candidates carry `verification_status="unverified"` for
   administrator review and duplicate checking.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from dataclasses import asdict, dataclass
from typing import Iterable, List
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

USER_AGENT = "NariSafeBangladeshResearchBot/1.0 (+https://narisafe-bd.org/about)"

STOP_WORDS = {
    "the", "a", "an", "in", "on", "at", "of", "for", "and", "to", "near", "report"
}


@dataclass(frozen=True)
class ApprovedSourceConfig:
    source_name: str
    base_url: str
    feed_url: str
    terms_approved: bool


@dataclass
class NewsCandidate:
    headline: str
    source_name: str
    published_at: str
    reported_location: str
    district: str
    category_slug: str
    article_url: str
    summary: str
    verification_status: str = "unverified"
    duplicate_group_hash: str = ""
    is_demonstration: bool = True


def tokenize_headline(headline: str) -> List[str]:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", headline.lower())
    return [t for t in cleaned.split() if len(t) > 2 and t not in STOP_WORDS]


def compute_duplicate_hash(district: str, published_at: str, headline: str) -> str:
    tokens = sorted(set(tokenize_headline(headline)))[:5]
    raw = f"{district.strip().lower()}|{published_at[:7]}|{'-'.join(tokens)}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def jaccard_similarity(headline_a: str, headline_b: str) -> float:
    set_a = set(tokenize_headline(headline_a))
    set_b = set(tokenize_headline(headline_b))
    if not set_a or not set_b:
        return 0.0
    union = set_a | set_b
    return round(len(set_a & set_b) / len(union), 2)


def can_fetch_url(source: ApprovedSourceConfig, target_url: str, robots_text: str | None = None) -> bool:
    """
    Verifies both explicit terms approval and robots.txt rules before fetching.
    If robots_text is None, fetches /robots.txt politely; fails closed on error.
    """
    if not source.terms_approved:
        return False

    parsed = urlparse(target_url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    rp = RobotFileParser()
    rp.set_url(robots_url)

    try:
        if robots_text is not None:
            rp.parse(robots_text.splitlines())
        else:
            rp.read()
        return rp.can_fetch(USER_AGENT, target_url)
    except Exception:
        # Fail closed when robots rules cannot be verified
        return False


def prepare_unverified_candidates(raw_items: Iterable[dict]) -> List[NewsCandidate]:
    """
    Normalizes raw feed items into unverified NewsCandidate objects with
    duplicate hashes. Never marks records as verified.
    """
    candidates: List[NewsCandidate] = []
    for item in raw_items:
        dup_hash = compute_duplicate_hash(
            district=item["district"],
            published_at=item["published_at"],
            headline=item["headline"],
        )
        candidates.append(
            NewsCandidate(
                headline=item["headline"].strip(),
                source_name=item["source_name"].strip(),
                published_at=item["published_at"],
                reported_location=item["reported_location"].strip(),
                district=item["district"].strip(),
                category_slug=item["category_slug"].strip(),
                article_url=item["article_url"].strip(),
                summary=item.get("summary", "").strip(),
                verification_status="unverified",
                duplicate_group_hash=dup_hash,
                is_demonstration=bool(item.get("is_demonstration", True)),
            )
        )
    return candidates


def run_self_test() -> None:
    unapproved = ApprovedSourceConfig(
        source_name="Unapproved Site",
        base_url="https://example.org",
        feed_url="https://example.org/rss",
        terms_approved=False,
    )
    assert can_fetch_url(unapproved, "https://example.org/news", "User-agent: *\nAllow: /") is False

    approved = ApprovedSourceConfig(
        source_name="Approved Civic Feed",
        base_url="https://example.org",
        feed_url="https://example.org/rss",
        terms_approved=True,
    )
    assert can_fetch_url(approved, "https://example.org/private/1", "User-agent: *\nDisallow: /private/") is False
    assert can_fetch_url(approved, "https://example.org/public/1", "User-agent: *\nAllow: /public/") is True

    sample = prepare_unverified_candidates([
        {
            "headline": "Evening transit lighting review in Mirpur 10",
            "source_name": "Civic Feed (Demo)",
            "published_at": "2026-11-18",
            "reported_location": "Mirpur 10",
            "district": "Dhaka",
            "category_slug": "sexual-harassment",
            "article_url": "https://example.org/public/1",
            "summary": "Demo compliance test item.",
        }
    ])
    assert len(sample) == 1
    assert sample[0].verification_status == "unverified"
    assert len(sample[0].duplicate_group_hash) == 16
    assert jaccard_similarity("Evening transit lighting Mirpur", "Mirpur evening transit lighting") == 1.0
    print(json.dumps({"self_test": "passed", "sample_candidate": asdict(sample[0])}, indent=2))


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        run_self_test()
    else:
        print("Use --self-test to verify compliant robots.txt & duplicate hashing checks.")
