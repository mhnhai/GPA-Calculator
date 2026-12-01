"""Dữ liệu chương trình đào tạo, theo description.md.

Mỗi ngành kế thừa môn của các nhóm chung phía trên (theo parent):
  COMMON ← LAW_COMMON ← LAW, LAW_ADMIN
  COMMON ← CHEM, MATH
"""

# (code, name, sort_order)
COURSE_GROUPS = [
    ("GDTC", "Giáo dục thể chất", 1),
    ("NGOAI_NGU", "Ngoại ngữ", 2),
    ("DAI_CUONG", "Tự chọn đại cương", 3),
    ("NGOAI_NGU_CHUYEN_MON", "Ngoại ngữ chuyên môn", 4),
    ("THUAT_NGU_PHAP_LY", "Thuật ngữ pháp lý", 5),
    ("CHUYEN_NGANH_1", "Tự chọn chuyên ngành 1", 6),
    ("CHUYEN_NGANH_2", "Tự chọn chuyên ngành 2 / Tốt nghiệp", 7),
]

# "required": môn bắt buộc
# "groups": nhóm tự chọn → danh sách mã, hoặc {tên nhánh: danh sách mã}
CURRICULA = {
    "COMMON": {
        "required": [
            "QP010E", "QP011E", "QP012", "QP013",
            "ML014", "ML016", "ML018", "ML019", "ML021",
        ],
        "groups": {
            "GDTC": ["TC100"],
            "NGOAI_NGU": {
                "Anh văn căn bản": ["XH023", "XH024", "XH025"],
                "Anh văn tăng cường": ["XH031", "XH032", "XH033"],
                "Pháp văn căn bản": ["FL001", "FL002", "FL003"],
                "Pháp văn tăng cường": ["FL007", "FL008", "FL009"],
            },
            "DAI_CUONG": ["ML007", "XH028", "KN002E"],
        },
    },
    "LAW_COMMON": {
        "required": [
            # Đại cương
            "TN033", "TN034", "KL051",
            # Cơ sở ngành
            "KL101", "KL102", "KL301", "KL302", "KL113E", "KL105", "KL115",
            "KL131", "KL132", "KL123", "KL124",
            # Chuyên ngành ở Hành chính, cơ sở ngành ở Tư pháp
            "KL327", "KL328", "KL375",
            # Chuyên ngành
            "KL376", "KL335", "KL404",
        ],
        "groups": {
            "DAI_CUONG": ["KL233E"],
            "THUAT_NGU_PHAP_LY": ["KL116", "KL117"],
            "CHUYEN_NGANH_1": ["KL333", "KL406"],
            "CHUYEN_NGANH_2": ["KL370", "KL411", "KL431", "KL397"],
        },
    },
    "LAW": {
        "required": [
            # Cơ sở ngành
            "KL127E", "KL130",
            # Chuyên ngành
            "KL222", "KL223", "KL203", "KL224", "KL204", "KL225", "KL205",
            "KL226", "KL206", "KL207", "KL344E", "KL401", "KL208E",
        ],
        "groups": {
            "DAI_CUONG": ["XH011", "KN001"],
            "CHUYEN_NGANH_1": [
                "KL108E", "KL403", "KL353", "KL400", "KL410E", "KL114",
                "KL429E", "KL428E",
            ],
            "CHUYEN_NGANH_2": [
                "KL412", "KL413E", "KL414E", "KL415E", "KL416E", "KL417E",
            ],
        },
    },
    "LAW_ADMIN": {
        "required": [
            # Cơ sở ngành
            "KL118", "KL119", "KL231", "KL133", "KL122", "KL114",
            # Chuyên ngành
            "KL303", "KL304", "KL210", "KL353", "KL365", "KL371", "KL227",
            "KL377", "KL383", "KL385", "KL386", "KL378",
        ],
        "groups": {
            "DAI_CUONG": ["XH011E", "KN001E"],
            "CHUYEN_NGANH_1": [
                "KL380E", "KL211E", "KL212E", "KL229E", "KL344", "KL420E",
            ],
            "CHUYEN_NGANH_2": [
                "KL418E", "KL419", "KL382E", "KL421E", "KL422E", "KL423E",
            ],
        },
    },
    "CHEM": {
        "required": [
            # Đại cương
            "CT003", "CT004", "KL001E", "TN059", "TN044", "TN048", "TN049",
            "TN042", "TN043",
            # Cơ sở ngành
            "TN427E", "TN101", "TN102", "TN103", "TN236", "TN173", "TN247",
            "TN107", "TN111", "TN112", "TN249E", "TN178", "TN108", "TN109",
            "TN110", "TN115", "TN180", "TN117", "TN182", "TN301",
            # Chuyên ngành
            "TN363", "TN364", "TN437", "TN312", "TN438", "TN322", "TN308",
            "TN309", "TN310", "TN439", "TN292", "TN245E", "TN319", "TN323",
            "TN496E",
        ],
        "groups": {
            "DAI_CUONG": ["XH011", "KN001E", "XH012", "XH014"],
            "NGOAI_NGU_CHUYEN_MON": ["TN163", "XH019"],
            "CHUYEN_NGANH_1": [
                "TN452", "TN379", "TN395E", "TN498", "TN473", "TN465E",
                "TN313E", "TN339", "TN327E", "TN387E", "TN300E",
            ],
            "CHUYEN_NGANH_2": [
                "TN338", "TN246", "TN575", "TN455", "TN381", "TN367E",
                "NS318", "TN522", "TN523", "TN384E", "TN435", "TN243E",
                "TN461E", "TN500",
            ],
        },
    },
    "MATH": {
        "required": [
            # Đại cương
            "CT003", "CT004", "KL010E", "TN100", "TN079",
            # Cơ sở ngành
            "TN066E", "TN093", "TN081", "TN440E", "TN082", "TN160", "SP304E",
            "TN050", "TN464", "TN189", "TN344", "TN191", "TN164",
            # Chuyên ngành
            "TN544", "TN372", "TN556", "TN545", "TN346E", "TN546", "TN547",
            "TN441", "TN557", "TN539", "TN442", "TN548", "TN549",
        ],
        "groups": {
            "DAI_CUONG": ["XH011", "KN001E", "XH012", "XH014"],
            "NGOAI_NGU_CHUYEN_MON": ["TN075E", "XH019"],
            "CHUYEN_NGANH_1": [
                "TN370", "TN558", "TN559", "TN467E", "TN443", "TN560", "TN355",
                "TN185", "TN495", "TN561", "TN562", "TN426", "TN563", "TN564",
                "TN354E", "TN462E", "TN565",
            ],
            "CHUYEN_NGANH_2": [
                "TN360", "TN253", "TN566", "TN080", "TN469E", "TN278E",
                "TN540E", "TN352", "TN487E", "SG156",
            ],
        },
    },
}

_LAW_REQUIREMENTS = {
    "GDTC": 3,
    "NGOAI_NGU": 10,
    "DAI_CUONG": 6,
    "THUAT_NGU_PHAP_LY": 2,
    "CHUYEN_NGANH_1": 10,
    "CHUYEN_NGANH_2": 10,
}

# Số tín chỉ phải chọn trong từng nhóm, theo ngành
GROUP_REQUIREMENTS = {
    "LAW": _LAW_REQUIREMENTS,
    "LAW_ADMIN": _LAW_REQUIREMENTS,
    "CHEM": {
        "GDTC": 3,
        "NGOAI_NGU": 10,
        "DAI_CUONG": 2,
        "NGOAI_NGU_CHUYEN_MON": 2,
        "CHUYEN_NGANH_1": 6,
        "CHUYEN_NGANH_2": 10,
    },
    "MATH": {
        "GDTC": 3,
        "NGOAI_NGU": 10,
        "DAI_CUONG": 2,
        "NGOAI_NGU_CHUYEN_MON": 2,
        "CHUYEN_NGANH_1": 11,
        "CHUYEN_NGANH_2": 10,
    },
}
