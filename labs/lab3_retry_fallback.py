"""Lab 3: retry the right errors, back off with jitter, then degrade gracefully.

`call_model` is a fake that throttles, so you can watch the policy work offline.
With the real OpenAI client, set max_retries=0 so the SDK and tenacity don't both retry.
"""
import random

from tenacity import (RetryError, retry, retry_if_exception_type, stop_after_attempt,
                      wait_random_exponential)


class RateLimited(Exception):   # stands in for a 429
    pass


class BadRequest(Exception):    # stands in for a 400: never retry, it fails the same way
    pass


attempts = 0


@retry(
    retry=retry_if_exception_type((RateLimited, TimeoutError)),   # only retryable errors
    wait=wait_random_exponential(multiplier=0.05, max=1),         # exponential backoff with jitter
    stop=stop_after_attempt(4),                                   # cap the attempts
)
def call_model(prompt: str, fail_times: int) -> str:
    global attempts
    attempts += 1
    if prompt == "":
        raise BadRequest("empty prompt")
    if attempts <= fail_times:
        raise RateLimited("429 Too Many Requests")
    return f"answer to {prompt!r}"


def ask(prompt: str, fail_times: int) -> str:
    """Try the model, and fall back to something useful instead of an error page."""
    global attempts
    attempts = 0
    try:
        return call_model(prompt, fail_times)
    except RetryError:
        return "Assistant is busy. Here are the top search results instead."
    except BadRequest as err:
        return f"Not retried: {err}"
    finally:
        print(f"  attempts={attempts}")


if __name__ == "__main__":
    random.seed(1)
    print(ask("where is order A102?", fail_times=2))   # recovers on attempt 3
    print(ask("where is order A102?", fail_times=10))  # gives up after 4, falls back
    print(ask("", fail_times=0))                       # 400-style error, tried once
