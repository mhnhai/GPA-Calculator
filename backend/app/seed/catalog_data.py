"""Danh sách môn học mặc định để seed vào course_catalog."""

COURSE_CATALOG = [
    # Môn chung
    ("ML014", "Triết học Mác - Lênin", 3),
    ("ML016", "Kinh tế chính trị Mác - Lênin", 2),
    ("ML018", "Chủ nghĩa xã hội khoa học", 2),
    ("ML019", "Lịch sử Đảng Cộng sản Việt Nam", 2),
    ("ML021", "Tư tưởng Hồ Chí Minh", 2),
    ("KL051", "Quyền con người", 2),
    ("ML007", "Logic học đại cương", 2),
    ("XH028", "Xã hội học đại cương", 2),
    ("XH011E", "Cơ sở văn hóa Việt Nam", 2),
    ("KL233E", "Học thuyết pháp lý", 2),
    ("KN001E", "Kỹ năng mềm", 2),
    ("KN002E", "Đổi mới sáng tạo và khởi nghiệp", 2),
    
    # Môn cơ sở ngành
    ("KL101", "Lý luận nhà nước và pháp luật 1", 2),
    ("KL102", "Lý luận nhà nước và pháp luật 2", 2),
    ("KL301", "Luật hiến pháp 1", 2),
    ("KL302", "Luật hiến pháp 2", 2),
    ("KL113E", "Lịch sử nhà nước và pháp luật", 2),
    ("KL105", "Luật so sánh", 2),
    ("KL115", "Phương pháp nghiên cứu khoa học - Luật", 2),
    
    # Luật hình sự
    ("KL118", "Luật hình sự phần chung", 2),
    ("KL119", "Luật hình sự phần riêng", 2),
    
    # Luật dân sự
    ("KL231", "Luật dân sự: Chủ thể, tài sản, quyền sở hữu và quyền thừa kế", 2),
    ("KL133", "Luật dân sự: Nghĩa vụ dân sự", 2),
    
    # Pháp luật thương mại
    ("KL131", "Pháp luật thương mại 1", 2),
    ("KL132", "Pháp luật thương mại 2", 2),
    
    # Các môn luật khác
    ("KL122", "Luật hôn nhân và gia đình", 2),
    ("KL123", "Luật lao động", 3),
    ("KL124", "Luật tài chính nhà nước", 3),
    ("KL114", "Soạn thảo văn bản pháp luật", 2),
    ("KL116", "Thuật ngữ pháp lý - Tiếng Anh", 2),
    ("KL117", "Thuật ngữ pháp lý - Tiếng Pháp", 2),
    
    # Luật hành chính
    ("KL303", "Luật hành chính 1", 2),
    ("KL304", "Luật hành chính 2", 2),
    ("KL378", "Luật hành chính 3", 2),
    ("KL210", "Pháp luật về quy hoạch và giải phóng mặt bằng", 2),
    ("KL353", "Pháp luật về khiếu nại và khiếu kiện hành chính", 2),
    ("KL365", "Pháp luật về thanh tra", 2),
    
    # Tố tụng
    ("KL371", "Luật tố tụng hình sự", 2),
    ("KL227", "Pháp luật tố tụng dân sự", 3),
    
    # Luật đất đai, môi trường
    ("KL327", "Luật đất đai", 3),
    ("KL328", "Luật môi trường", 2),
    ("KL420E", "Pháp luật về giá đất", 2),
    ("KL423E", "Pháp luật về thanh tra đất đai", 2),
    
    # Công pháp, tư pháp quốc tế
    ("KL375", "Công pháp quốc tế", 3),
    ("KL376", "Tư pháp quốc tế", 3),
    
    # Luật xây dựng, nhà ở
    ("KL377", "Pháp luật về xây dựng", 2),
    ("KL386", "Pháp luật về nhà ở", 2),
    ("KL385", "Thủ tục hành chính về nhà đất", 2),
    
    # Quản lý nhà nước
    ("KL383", "Quản lý nhà nước về hộ tịch", 2),
    ("KL418E", "Quản lý nhà nước về đô thị và nông thôn", 2),
    ("KL382E", "Tổ chức công sở và nhân sự hành chính", 2),
    
    # Sở hữu trí tuệ, hợp đồng
    ("KL335", "Pháp luật về sở hữu trí tuệ", 2),
    ("KL404", "Luật hợp đồng thông dụng", 2),
    ("KL344", "Bảo đảm nghĩa vụ", 2),
    
    # Luật an sinh, lao động
    ("KL380E", "Luật an sinh xã hội", 2),
    
    # Luật nước ngoài
    ("KL211E", "Luật hiến pháp nước ngoài", 2),
    ("KL212E", "Luật hành chính các nước", 2),
    ("KL229E", "Luật hiến pháp chuyên sâu", 2),
    
    # Luật thương mại quốc tế
    ("KL333", "Luật thương mại quốc tế", 2),
    
    # Thực hành, nghiệp vụ
    ("KL406", "Thực hành nghề Luật", 2),
    ("KL397", "Nghiệp vụ tòa án", 2),
    ("KL419", "Kỹ thuật soạn thảo văn bản hành chính", 2),
    ("KL421E", "Các hoạt động hành chính tư pháp", 2),
    ("KL422E", "Xử phạt vi phạm hành chính trong một số lĩnh vực", 2),
    
    # Tốt nghiệp - Luật
    ("KL370", "Luận văn tốt nghiệp - Luật", 10),
    ("KL411", "Tiểu luận tốt nghiệp - Luật", 4),
    ("KL431", "Thực tập tốt nghiệp", 2),
    
    # ========== NGÀNH HÓA HỌC ==========
    
    # Môn chung bổ sung
    ("KL001E", "Pháp luật đại cương", 2),
    ("XH011", "Cơ sở văn hóa Việt Nam", 2),
    ("XH012", "Tiếng Việt thực hành", 2),
    ("XH014", "Văn bản và lưu trữ học đại cương", 2),
    
    # Toán, Lý, Sinh
    ("TN059", "Toán cao cấp B", 3),
    ("TN044", "Xác suất thống kê B", 2),
    ("TN048", "Vật lý đại cương", 3),
    ("TN049", "TT. Vật lý đại cương", 1),
    ("TN042", "Sinh học đại cương", 2),
    ("TN043", "TT. Sinh học đại cương", 1),
    ("TN427E", "An toàn và quản lý phòng thí nghiệm", 2),
    
    # Hóa học đại cương
    ("TN101", "Hóa học đại cương 1", 2),
    ("TN102", "Hóa học đại cương 2", 3),
    ("TN103", "TT. Hóa học đại cương 2", 1),
    
    # Hóa vô cơ
    ("TN236", "Hóa vô cơ 1", 3),
    ("TN173", "TT. Hóa vô cơ 1", 1),
    ("TN247", "Hóa vô cơ 2", 3),
    ("TN107", "TT. Hóa vô cơ 2", 1),
    ("TN465E", "Hóa vô cơ sinh hóa", 2),
    
    # Hóa hữu cơ
    ("TN111", "Hóa hữu cơ 1", 3),
    ("TN112", "TT. Hóa hữu cơ 1", 1),
    ("TN249E", "Hóa hữu cơ 2", 3),
    ("TN178", "TT. Hóa hữu cơ 2", 1),
    ("TN327E", "Tổng hợp hữu cơ", 2),
    ("TN387E", "Tổng hợp bất đối xứng", 2),
    
    # Hóa lý
    ("TN108", "Hóa lý 1", 3),
    ("TN109", "Hóa lý 2", 3),
    ("TN110", "TT. Hóa lý", 2),
    
    # Hóa phân tích
    ("TN115", "Hóa phân tích 1", 3),
    ("TN180", "TT. Hóa phân tích 1", 1),
    ("TN117", "Hóa phân tích 2", 3),
    ("TN182", "TT. Hóa phân tích 2", 1),
    ("TN438", "Phân tích kỹ thuật", 3),
    ("TN322", "TT. Phân tích kỹ thuật", 1),
    ("TN308", "Các phương pháp phân tích hiện đại", 3),
    ("TN309", "TT. Các phương pháp phân tích hiện đại", 1),
    ("TN292", "Các phương pháp phân tích không hủy mẫu", 2),
    ("TN323", "Các phương pháp thống kê hóa học", 2),
    
    # Hóa lượng tử, phổ nghiệm
    ("TN301", "Hóa lượng tử đại cương", 2),
    ("TN310", "Các phương pháp phổ nghiệm hữu cơ", 3),
    
    # Anh văn, Pháp văn chuyên ngành
    ("TN163", "Anh văn chuyên môn - Hóa học", 2),
    ("XH019", "Pháp văn chuyên môn - KH&CN", 2),
    
    # Hóa sinh
    ("TN363", "Hóa sinh học", 2),
    ("TN364", "TT. Hóa sinh học", 1),
    
    # Hóa môi trường
    ("TN437", "Hóa môi trường", 3),
    ("TN312", "TT. Hóa môi trường", 1),
    ("TN339", "Độc chất học môi trường", 2),
    
    # Kiểm nghiệm
    ("TN439", "Kiểm nghiệm dược phẩm và thực phẩm", 3),
    ("TN245E", "Phương pháp phân tích độc chất và kháng sinh trong động thực vật", 2),
    
    # Hóa học hợp chất thiên nhiên
    ("TN243E", "Hóa học dược liệu", 2),
    ("TN452", "Hóa học hợp chất thiên nhiên", 3),
    ("TN379", "TT. Hóa học hợp chất thiên nhiên", 1),
    ("TN395E", "Kỹ thuật tách chiết hợp chất thiên nhiên", 2),
    
    # Vật liệu nano
    ("TN498", "Kỹ thuật vật liệu nano", 3),
    ("TN473", "TT. Tổng hợp vật liệu nano", 1),
    
    # Tin học, ứng dụng
    ("TN313E", "Tin học ứng dụng trong hóa học", 2),
    ("TN300E", "Hóa học ứng dụng", 2),
    
    # Phương pháp nghiên cứu
    ("TN496E", "Phương pháp nghiên cứu khoa học - Hóa học", 2),
    ("TN319", "Tham quan thực tế", 1),
    
    # Hóa dược
    ("TN455", "Tổng hợp Hóa dược", 3),
    ("TN381", "TT. Tổng hợp Hóa dược", 1),
    ("TN367E", "Hóa dược", 3),
    ("TN522", "Bào chế và sinh dược học", 3),
    ("TN523", "TT. Bào chế và sinh dược học", 1),
    ("TN384E", "Thử nghiệm sinh học", 2),
    ("TN435", "TT. Thử nghiệm sinh học", 1),
    
    # Hóa thực phẩm
    ("NS318", "Hóa học thực phẩm", 3),
    
    # Vật liệu y sinh
    ("TN461E", "Vật liệu y sinh", 2),
    ("TN500", "TT. Vật liệu y sinh", 1),
    
    # Tốt nghiệp - Hóa học
    ("TN338", "Luận văn tốt nghiệp - Hóa học", 10),
    ("TN246", "Tiểu luận tốt nghiệp - Hóa học", 4),
    ("TN575", "Thực tập cơ sở - Hóa học", 6),

    # ========== HỌC PHẦN ĐIỀU KIỆN (*) ==========

    # Giáo dục quốc phòng, thể chất
    ("QP010E", "Giáo dục quốc phòng và An ninh 1", 2),
    ("QP011E", "Giáo dục quốc phòng và An ninh 2", 2),
    ("QP012", "Giáo dục quốc phòng và An ninh 3", 2),
    ("QP013", "Giáo dục quốc phòng và An ninh 4", 2),
    ("TC100", "Giáo dục thể chất 1+2+3", 3),

    # Ngoại ngữ
    ("XH023", "Anh văn căn bản 1", 4),
    ("XH024", "Anh văn căn bản 2", 3),
    ("XH025", "Anh văn căn bản 3", 3),
    ("XH031", "Anh văn tăng cường 1", 4),
    ("XH032", "Anh văn tăng cường 2", 3),
    ("XH033", "Anh văn tăng cường 3", 3),
    ("FL001", "Pháp văn căn bản 1", 4),
    ("FL002", "Pháp văn căn bản 2", 3),
    ("FL003", "Pháp văn căn bản 3", 3),
    ("FL007", "Pháp văn tăng cường 1", 4),
    ("FL008", "Pháp văn tăng cường 2", 3),
    ("FL009", "Pháp văn tăng cường 3", 3),

    # Tin học, năng lực số
    ("TN033", "Tin học căn bản", 1),
    ("TN034", "Thực hành Tin học căn bản", 2),
    ("CT003", "Năng lực số ứng dụng", 1),
    ("CT004", "Thực hành Năng lực số ứng dụng", 2),

    # ========== BIẾN THỂ MÃ ==========
    ("KN001", "Kỹ năng mềm", 2),

    # ========== LUẬT TƯ PHÁP ==========

    # Cơ sở ngành
    ("KL127E", "Luật hành chính", 3),
    ("KL130", "Luật dân sự: lý luận chung về luật dân sự", 2),

    # Chuyên ngành bắt buộc
    ("KL222", "Luật hình sự: Những vấn đề lý luận về tội phạm", 2),
    ("KL223", "Luật hình sự: Những vấn đề lý luận về hình phạt", 2),
    ("KL203", "Luật hình sự: Định tội và định khung hình phạt", 3),
    ("KL224", "Luật dân sự: Tài sản, quyền sở hữu và quyền thừa kế", 3),
    ("KL204", "Luật dân sự: Nghĩa vụ dân sự và hợp đồng dân sự", 3),
    ("KL225", "Những vấn đề lý luận chung về luật tố tụng hình sự", 2),
    ("KL205", "Trình tự, thủ tục giải quyết vụ án hình sự", 3),
    ("KL226", "Những vấn đề lý luận chung về luật tố tụng dân sự", 2),
    ("KL206", "Trình tự, thủ tục giải quyết vụ việc dân sự", 3),
    ("KL207", "Pháp luật về quan hệ hôn nhân và quan hệ gia đình", 3),
    ("KL344E", "Bảo đảm nghĩa vụ", 2),
    ("KL401", "Tội phạm học", 2),
    ("KL208E", "Luật hình sự quốc tế", 2),

    # Tự chọn chuyên ngành 1
    ("KL108E", "Luật dân sự La Mã", 2),
    ("KL403", "Giám định pháp y", 2),
    ("KL400", "Khoa học điều tra hình sự", 2),
    ("KL410E", "Luật về bất động sản", 2),
    ("KL429E", "Luật trách nhiệm dân sự", 2),
    ("KL428E", "Pháp luật về kinh doanh bảo hiểm", 2),

    # Chuyên đề tốt nghiệp
    ("KL412", "Chuyên đề luật hình sự và tố tụng hình sự", 2),
    ("KL413E", "Chuyên đề luật dân sự và tố tụng dân sự", 2),
    ("KL414E", "Chuyên đề luật thương mại và tố tụng thương mại", 2),
    ("KL415E", "Chuyên đề luật hành chính và tố tụng hành chính", 2),
    ("KL416E", "Chuyên đề luật sở hữu trí tuệ và chuyển giao công nghệ", 2),
    ("KL417E", "Pháp luật về bảo vệ quyền lợi người tiêu dùng", 2),

    # ========== NGÀNH TOÁN ỨNG DỤNG ==========

    # Đại cương
    ("KL010E", "Pháp luật đại cương và quyền con người", 2),
    ("TN100", "Phương pháp nghiên cứu khoa học - TTK", 2),
    ("TN079", "Lập trình Python căn bản", 3),

    # Cơ sở ngành
    ("TN066E", "Logic toán học", 2),
    ("TN093", "Đại số tuyến tính - TK", 3),
    ("TN081", "Phép tính vi tích phân hàm một biến", 4),
    ("TN440E", "Xác suất và thống kê - TTK", 4),
    ("TN082", "Phép tính vi tích phân hàm nhiều biến", 3),
    ("TN160", "Đại số đại cương", 3),
    ("SP304E", "Quy hoạch tuyến tính", 2),
    ("TN050", "Phương trình vi phân - TUD", 2),
    ("TN464", "Giải tích thực", 3),
    ("TN189", "Giải tích phức", 3),
    ("TN344", "Phương pháp tính - TTK", 3),
    ("TN191", "Giải tích hàm", 3),
    ("TN164", "Lý thuyết độ đo và tích phân", 3),
    ("TN075E", "Anh văn chuyên môn Toán ứng dụng", 2),

    # Chuyên ngành bắt buộc
    ("TN544", "Lý thuyết đồ thị và ứng dụng", 3),
    ("TN372", "Mô hình toán học", 3),
    ("TN556", "Ứng dụng Matlab trong tính toán số và dữ liệu", 3),
    ("TN545", "Giải tích tensor và ứng dụng", 3),
    ("TN346E", "Xử lý số liệu thống kê", 3),
    ("TN546", "Mô phỏng", 3),
    ("TN547", "Ứng dụng toán cho học máy", 3),
    ("TN441", "Thống kê nhiều chiều", 3),
    ("TN557", "Thực tập và thực tế - TUD", 1),
    ("TN539", "Phương trình đạo hàm riêng - TUD", 3),
    ("TN442", "Quá trình ngẫu nhiên", 3),
    ("TN548", "Chuỗi thời gian", 3),
    ("TN549", "Phương pháp số cho đại số tuyến tính", 2),

    # Tự chọn chuyên ngành 1
    ("TN370", "Xác suất nâng cao", 3),
    ("TN558", "Lý thuyết trò chơi ngẫu nhiên", 3),
    ("TN559", "Tính toán ngẫu nhiên", 2),
    ("TN467E", "Phân loại và phân tích chùm", 3),
    ("TN443", "Thống kê kinh tế - xã hội", 3),
    ("TN560", "Mô hình tuyến tính", 3),
    ("TN355", "Thống kê Bayes", 3),
    ("TN185", "Cấu trúc dữ liệu - TTK", 3),
    ("TN495", "Khai thác dữ liệu", 3),
    ("TN561", "Học sâu", 2),
    ("TN562", "Đại số tuyến tính ứng dụng", 3),
    ("TN426", "Ứng dụng tin học cho toán", 3),
    ("TN563", "Lý thuyết hàm đa trị", 3),
    ("TN564", "Giải tích hàm khoảng", 3),
    ("TN354E", "Thuật toán tối ưu", 2),
    ("TN462E", "Chuyên đề Toán ứng dụng", 2),
    ("TN565", "Chuyên đề Toán ứng dụng phổ thông", 3),

    # Tự chọn chuyên ngành 2 / Tốt nghiệp
    ("TN360", "Luận văn tốt nghiệp - TTK", 10),
    ("TN253", "Tiểu luận tốt nghiệp - TTK", 4),
    ("TN566", "Thực tập cơ sở Toán ứng dụng", 6),
    ("TN080", "Toán tài chính", 3),
    ("TN469E", "Phương pháp số hiện đại", 3),
    ("TN278E", "Hệ động lực", 3),
    ("TN540E", "Lý thuyết mật mã", 3),
    ("TN352", "Lý thuyết quy hoạch phi tuyến", 2),
    ("TN487E", "Chuyên đề thống kê ứng dụng", 2),
    ("SG156", "Ứng dụng công nghệ thông tin trong dạy học Toán", 2),
]

# Học phần điều kiện (*)
CONDITIONAL_COURSE_CODES = {
    "QP010E", "QP011E", "QP012", "QP013", "TC100",
    "XH023", "XH024", "XH025", "XH031", "XH032", "XH033",
    "FL001", "FL002", "FL003", "FL007", "FL008", "FL009",
    "TN033", "TN034", "CT003", "CT004",
}
