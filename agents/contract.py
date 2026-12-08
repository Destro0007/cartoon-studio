"""Studio foundation (spec v3 sections 2,19,22): task contract, job lifecycle, versioned assets, QC issues, locking."""
import json, time, hashlib, os
LIFECYCLE = ["CREATED","VALIDATED","QUEUED","CLAIMED","RUNNING","SUBMITTED","AUTOMATIC_QA","HUMAN_REVIEW","APPROVED","REJECTED","LOCKED","ARCHIVED"]
NEXT = {"CREATED":["VALIDATED"],"VALIDATED":["QUEUED"],"QUEUED":["CLAIMED"],"CLAIMED":["RUNNING"],"RUNNING":["SUBMITTED","REJECTED"],
        "SUBMITTED":["AUTOMATIC_QA"],"AUTOMATIC_QA":["HUMAN_REVIEW","APPROVED","REJECTED"],"HUMAN_REVIEW":["APPROVED","REJECTED"],
        "APPROVED":["LOCKED"],"REJECTED":["QUEUED","ARCHIVED"],"LOCKED":["ARCHIVED"],"ARCHIVED":[]}
TICKS = 48000  # integer timebase per second
MAX_RETRY = 3
def ticks(sec): return int(round(sec * TICKS))

def task(project, shot, dept, role, objective, inputs=(), locked=(), schema=None, rubric=None, cost_limit=1.0, min_conf=0.6, task_id=None):
    return {"task_id": task_id or f"{shot}-{dept}-{role}", "project_id": project, "shot_id": shot, "department": dept, "role": role,
            "objective": objective, "permitted_inputs": list(inputs), "locked_constraints": list(locked), "expected_schema": schema or {},
            "rubric": rubric or {}, "cost_limit": cost_limit, "confidence_requirement": min_conf, "state": "CREATED", "attempts": 0, "history": []}

def move(t, new, note=""):
    if new not in NEXT[t["state"]]: raise ValueError(f"{t['task_id']}: illegal {t['state']} -> {new}")
    if new == "QUEUED" and t["state"] == "REJECTED":
        t["attempts"] += 1
        if t["attempts"] >= MAX_RETRY: raise ValueError(f"{t['task_id']}: retry limit")
    t["history"].append({"from": t["state"], "to": new, "at": time.time(), "note": note}); t["state"] = new; return t

def result(task_id, status, output, sources=(), assumptions=(), confidence=0.5, scores=None, risks=(), follow_ups=(), version="", seed=None):
    assert status in ("completed","needs_review","blocked","failed") and 0 <= confidence <= 1
    return {"task_id": task_id, "status": status, "result": output, "source_asset_ids": list(sources), "assumptions": list(assumptions),
            "confidence": confidence, "quality_scores": scores or {}, "risks": list(risks), "follow_up_jobs": list(follow_ups),
            "software_version": version, "seed": seed, "finished": time.time()}

def issue(kind, severity, shot, t0, t1, evidence, owner, repair, confidence):
    assert severity in ("blocker","major","minor","note")
    return {"type": kind, "severity": severity, "shot_id": shot, "range_ticks": [ticks(t0), ticks(t1)], "evidence": evidence,
            "responsible_department": owner, "recommended_repair": repair, "confidence": confidence}

class Store:
    """Immutable versioned assets with locking. Every change is a new version; approved versions are locked."""
    def __init__(self, path): self.path = path; self.db = json.load(open(path)) if os.path.exists(path) else {"assets": {}, "audit": []}
    def put(self, asset_id, owner, data, parents=(), by=""):
        vs = self.db["assets"].setdefault(asset_id, {"versions": [], "locked": None})
        v = len(vs["versions"]) + 1
        vs["versions"].append({"v": v, "owner": owner, "sha": hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()[:16],
                               "data": data, "parents": list(parents), "status": "draft", "by": by, "at": time.time()})
        self.db["audit"].append({"asset": asset_id, "v": v, "by": by, "action": "put"}); return v
    def approve_lock(self, asset_id, v, approver, author):
        if approver == author: raise PermissionError("agents cannot approve their own work")
        a = self.db["assets"][asset_id]; a["versions"][v-1]["status"] = "approved"; a["locked"] = v
        self.db["audit"].append({"asset": asset_id, "v": v, "by": approver, "action": "lock"})
    def put_checked(self, asset_id, owner, data, by, **k):
        a = self.db["assets"].get(asset_id)
        if a and a["locked"] and not k.pop("change_order", False): raise PermissionError(f"{asset_id} v{a['locked']} is locked: change order required")
        return self.put(asset_id, owner, data, by=by, **k)
    def downstream(self, asset_id):
        out = set(); 
        for aid, a in self.db["assets"].items():
            if any(asset_id in x["parents"] for x in a["versions"]): out.add(aid); out |= self.downstream(aid)
        return out
    def save(self): json.dump(self.db, open(self.path, "w"), indent=1)
