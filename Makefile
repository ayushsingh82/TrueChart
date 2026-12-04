PY := .venv/bin/python

.PHONY: setup test test-factory test-demo lint dataset generate validate evaluate demo docker-image

setup:
	/opt/homebrew/bin/python3.13 -m venv .venv
	$(PY) -m pip install -r requirements.txt

test: test-factory test-demo

test-factory:
	$(PY) -m pytest factory_tests

test-demo:
	cd factory/demo_repo && ../../$(PY) -m pytest

lint:
	.venv/bin/ruff check factory factory_tests

dataset:
	$(PY) -m factory.cli dataset --seed 42

generate:
	$(PY) -m factory.cli generate --seeds 42

validate:
	$(PY) -m factory.cli validate

evaluate:
	$(PY) -m factory.cli evaluate

# generate -> validate (gates + funnel) -> evaluate with the fake agents, from four seeds
demo:
	$(PY) -m factory.cli demo --seeds 42,43,44,45

# judge container for --executor docker (no network, limits, read-only root)
docker-image:
	docker build -f docker/judge.Dockerfile -t truechart-judge .
