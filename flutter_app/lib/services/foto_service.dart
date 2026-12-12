import 'package:image_picker/image_picker.dart';

class FotoService {
  final ImagePicker _picker = ImagePicker();

  /// Captura ou seleciona foto já comprimida para ~1280 px pelo plugin nativo.
  Future<String?> selecionarFoto({required ImageSource origem}) async {
    final arquivo = await _picker.pickImage(
      source: origem,
      maxWidth: 1280,
      maxHeight: 1280,
      imageQuality: 80,
    );
    return arquivo?.path;
  }
}
