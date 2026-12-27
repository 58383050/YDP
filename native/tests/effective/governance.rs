clauses! { "B00";
    deferred_choice, "EA-1011", "F17-UI01-NAVIGATION-REGRILL-01";
    decision_order, "EA-1076", "RUN-10";
    withdrawn_items, "EA-1077", "RUN-11";
}

clauses! { "B01";
    legacy_baseline, "EA-1029", "G01";
    disambiguate_questions, "EA-1037", "G10";
    compare_locked, "EA-1042", "G04-SOURCE-AUDIT";
    audit_candidates, "EA-1060", "G-FEAT-ARCHIVE-20261026";
    evidence_before_question, "EA-1061", "G-GRILL-BATCH-DETAIL-20261026";
    cross_feature_batch, "EA-1062", "G-GRILL-BATCH-DETAIL-20261026-ADDENDUM";
    outline_first, "EA-1063", "G-GOV-ARCH-CODE-QUALITY-20261029";
    preview_gate, "EA-1064", "G-GOV-UI-PREIMPLEMENTATION-20261029";
}

clauses! { "B07";
    missing_list, "EA-503-01", "G-CAND-524";
    list_scope, "EA-503-05", "G-CAND-524";
    management_entry, "EA-520-01", "G-CAND-541";
    import_fairness, "EA-785", "GM-255";
    request_replacement, "EA-790", "GM-260";
}

clauses! { "B08";
    no_sidebar, "EA-1049", "G25";
    no_notifications, "EA-1050", "G26";
}

clauses! { "B10";
    preferences, "EA-84", "G-CAND-90";
    save_draft, "EA-515-01", "G-CAND-536";
    discard_draft, "EA-515-02", "G-CAND-536";
    keyboard_order, "EA-516-03", "G-CAND-537";
}

clauses! { "B12";
    home_evidence, "EA-830", "PF-002";
    incremental, "EA-863", "PF-035";
    original_cover, "EA-883", "PF-055";
    selection_translation, "EA-894", "PF-066";
    creator_tags, "EA-896", "PF-068";
    missing_bulk, "EA-898", "PF-070";
    source_filter, "EA-917", "PF-089";
    feedback_position, "EA-920", "PF-092";
    same_creator, "EA-941", "PF-113";
    new_directory, "EA-943", "PF-115";
    extra_sites, "EA-960", "FS012";
    health_recovery, "EA-985", "FS037";
}
