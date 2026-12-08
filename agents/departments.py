"""15 departments x 10 divisions (spec v3). 'real' = implemented as code now; others are registered roles that become jobs only when needed."""
D = {
 "story": ["brief","world","characters","plot","scenes","dialogue","action","continuity","pacing","polish"],
 "storyboard": ["beats","staging","composition","coverage","axis","action_previs","dialogue_previs","transitions","animatic","alternatives"],
 "design": ["silhouette","face","proportion","turnarounds","costume","colour","expressions","mouth_hands_feet","accessories","identity_check"],
 "rigging": ["skeleton","deformation","ik_contacts","face_rig","mouth_rig","hands_props","hair_cloth","weapons","rig_ui","stress_test"],
 "voice": ["casting","script_prep","recording","cleanup","segmentation","word_align","phoneme_align","prosody","dialogue_edit","audio_qa"],
 "lipsync": ["verify","visemes","coarticulation","jaw","lips_cheeks","teeth_tongue","emotion","head_angle","smoothing","validate_repair"],
 "face": ["interpretation","gaze","blinks","brows","midface","expressions","micro","head_neck","asymmetry","readability"],
 "body": ["key_poses","locomotion","jumps","combat","gestures","balance","timing","secondary","inbetween","cleanup"],
 "camera": ["intent","placement","lens","composition","movement","eyelines","focus","action_camera","continuity","repair"],
 "background": ["concept","perspective","master_layout","shot_layout","layers","props","navigation","time_weather","depth","continuity"],
 "lighting": ["intent","lights","integration","shadows","colour_mgmt","compositing","atmosphere","motion_treatment","shot_matching","cleanup"],
 "effects": ["design","fire","water","debris","magic","impacts","soft_sim","interaction","passes","sim_qa"],
 "sound": ["spotting","foley","hard_fx","ambience","creature","composition","music_edit","premix","final_mix","audio_qc"],
 "qc": ["story","identity","animation","lipsync_face","camera_layout","light_fx","audio","technical","cross_shot","regression"],
 "render": ["prep","proxy","passes","fx_comp","farm","sequence_check","assembly","encode","delivery_qc","archive"]}
REAL = {"story": ["brief","scenes"], "voice": ["recording","phoneme_align"], "lipsync": ["visemes","smoothing"], "camera": ["placement","movement"],
        "body": ["locomotion"], "rigging": ["skeleton"], "render": ["proxy","encode"], "qc": ["technical"]}
def is_real(dept, div): return div in REAL.get(dept, [])
