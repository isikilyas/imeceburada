import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/constants.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';
import 'app_dropdown.dart';
import 'custom_term_field.dart';

TradeField? _fieldOf(String professionValue) {
  for (final field in tradeFields) {
    for (final branch in field.branches) {
      if (branch.professions.any((p) => p.value == professionValue)) return field;
    }
  }
  return null;
}

TradeBranch? _branchOf(String professionValue) {
  for (final field in tradeFields) {
    for (final branch in field.branches) {
      if (branch.professions.any((p) => p.value == professionValue)) return branch;
    }
  }
  return null;
}

String _normalizeTr(String s) {
  return s.replaceAll('İ', 'i').replaceAll('I', 'ı').toLowerCase().trim();
}

List<Option> _searchProfessions(String query) {
  final q = _normalizeTr(query);
  if (q.length < 2) return const [];
  return tradeCategories.where((p) => _normalizeTr(p.label).contains(q)).take(8).toList();
}

/// Alan → Branş → Meslek kademeli seçimi — web'deki TradeCategorySelect ile aynı.
class TradeCategoryPicker extends StatefulWidget {
  final String value;
  final ValueChanged<String> onChanged;

  /// Verilirse sadece bu etiketteki Alan'lar gösterilir (üyelik türüne göre
  /// daraltma) — web'deki allowedFieldLabels ile aynı. Serbest metin arama/
  /// "Diğer" alanı bundan etkilenmez.
  final List<String>? allowedFieldLabels;

  const TradeCategoryPicker({super.key, required this.value, required this.onChanged, this.allowedFieldLabels});

  @override
  State<TradeCategoryPicker> createState() => _TradeCategoryPickerState();
}

class _TradeCategoryPickerState extends State<TradeCategoryPicker> {
  late String _fieldLabel;
  late String _branchLabel;
  bool _showCustom = false;
  final TextEditingController _searchController = TextEditingController();
  String _search = '';

  List<TradeField> get _scopedFields => widget.allowedFieldLabels == null
      ? tradeFields
      : tradeFields.where((f) => widget.allowedFieldLabels!.contains(f.label)).toList();

  /// Daraltılmış liste + (varsa) o an seçili olan Alan — değer daraltma dışından
  /// gelmiş olsa bile (arama/"Diğer" ile) dropdown'un seçili value'suz kalıp
  /// Flutter'ın "DropdownButton value olmalı" hatasını fırlatmasını önler.
  List<TradeField> get _fields {
    final base = _scopedFields;
    if (base.any((f) => f.label == _fieldLabel)) return base;
    final current = tradeFields.firstWhere((f) => f.label == _fieldLabel, orElse: () => tradeFields.first);
    return [...base, current];
  }

  @override
  void initState() {
    super.initState();
    final locatedField = _fieldOf(widget.value)?.label;
    final locatedBranch = _branchOf(widget.value)?.label;
    _fieldLabel = locatedField ?? _scopedFields.first.label;
    _branchLabel = locatedBranch ?? _scopedFields.first.branches.first.label;
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _selectSearchResult(String professionValue) {
    final field = _fieldOf(professionValue);
    final branch = _branchOf(professionValue);
    if (field != null && branch != null) {
      setState(() {
        _fieldLabel = field.label;
        _branchLabel = branch.label;
        _search = '';
        _searchController.clear();
      });
    }
    widget.onChanged(professionValue);
  }

  @override
  void didUpdateWidget(covariant TradeCategoryPicker oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value) {
      final field = _fieldOf(widget.value);
      final branch = _branchOf(widget.value);
      if (field != null && branch != null) {
        setState(() {
          _fieldLabel = field.label;
          _branchLabel = branch.label;
        });
      }
    }
  }

  TradeField get _field => _fields.firstWhere((f) => f.label == _fieldLabel, orElse: () => _fields.first);

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final field = _field;
    final branch = field.branches.firstWhere(
      (b) => b.label == _branchLabel,
      orElse: () => field.branches.first,
    );
    final searchResults = _searchProfessions(_search);

    return Column(
      children: [
        TextField(
          controller: _searchController,
          onChanged: (v) => setState(() => _search = v),
          decoration: InputDecoration(
            labelText: t('widgets.tradeCategory.searchLabel'),
            hintText: t('widgets.tradeCategory.searchPlaceholder'),
          ),
        ),
        if (_search.trim().length >= 2)
          Container(
            margin: const EdgeInsets.only(top: 4, bottom: 12),
            constraints: const BoxConstraints(maxHeight: 240),
            decoration: BoxDecoration(
              border: Border.all(color: AppColors.ink700),
              borderRadius: BorderRadius.circular(8),
            ),
            child: searchResults.isEmpty
                ? Padding(
                    padding: const EdgeInsets.all(12),
                    child: Text(
                      t('widgets.tradeCategory.noResults'),
                      style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                    ),
                  )
                : ListView(
                    shrinkWrap: true,
                    children: searchResults.map((p) {
                      final loc = _fieldOf(p.value);
                      final branchLoc = _branchOf(p.value);
                      return ListTile(
                        dense: true,
                        title: Text(p.label, style: const TextStyle(color: AppColors.silver300, fontSize: 14)),
                        subtitle: loc != null && branchLoc != null
                            ? Text(
                                '${loc.label} › ${branchLoc.label}',
                                style: const TextStyle(color: AppColors.silver500, fontSize: 11),
                              )
                            : null,
                        onTap: () => _selectSearchResult(p.value),
                      );
                    }).toList(),
                  ),
          ),
        AppDropdown(
          label: t('widgets.tradeCategory.fieldLabel'),
          value: field.label,
          options: _fields.map((f) => Option(f.label, '${f.icon} ${f.label}')).toList(),
          onChanged: (v) {
            final nextField = _fields.firstWhere((f) => f.label == v);
            final nextBranch = nextField.branches.first;
            setState(() {
              _fieldLabel = v;
              _branchLabel = nextBranch.label;
            });
            widget.onChanged(nextBranch.professions.first.value);
          },
        ),
        AppDropdown(
          label: t('widgets.tradeCategory.branchLabel'),
          value: branch.label,
          options: field.branches.map((b) => Option(b.label, b.label)).toList(),
          onChanged: (v) {
            final nextBranch = field.branches.firstWhere((b) => b.label == v);
            setState(() => _branchLabel = v);
            widget.onChanged(nextBranch.professions.first.value);
          },
        ),
        AppDropdown(
          label: t('widgets.tradeCategory.professionLabel'),
          value: branch.professions.any((p) => p.value == widget.value)
              ? widget.value
              : branch.professions.first.value,
          options: branch.professions,
          onChanged: widget.onChanged,
        ),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: () => setState(() => _showCustom = !_showCustom),
            child: Text(
              _showCustom ? 'Listeden seç' : 'Listede yok mu? Kendi terimini yaz',
              style: const TextStyle(color: AppColors.silver500, fontSize: 12),
            ),
          ),
        ),
        if (_showCustom)
          CustomTermField(
            taxonomyType: 'TRADE_PROFESSION',
            onAdd: (v) {
              widget.onChanged(v);
              setState(() => _showCustom = false);
            },
          ),
      ],
    );
  }
}

/// Taşeron firmalar için çoklu branş/meslek seçimi — web'deki
/// TradeCategoryMultiSelect ile aynı: chip listesi + ekle butonu.
class TradeCategoryMultiPicker extends StatefulWidget {
  final List<String> values;
  final ValueChanged<List<String>> onChanged;

  /// Verilirse sadece bu etiketteki Alan'lar gösterilir — bkz. TradeCategoryPicker.
  final List<String>? allowedFieldLabels;

  const TradeCategoryMultiPicker({super.key, required this.values, required this.onChanged, this.allowedFieldLabels});

  @override
  State<TradeCategoryMultiPicker> createState() => _TradeCategoryMultiPickerState();
}

class _TradeCategoryMultiPickerState extends State<TradeCategoryMultiPicker> {
  late String _pending;

  @override
  void initState() {
    super.initState();
    final scoped = widget.allowedFieldLabels == null
        ? tradeFields
        : tradeFields.where((f) => widget.allowedFieldLabels!.contains(f.label)).toList();
    final fields = scoped.isEmpty ? tradeFields : scoped;
    _pending = fields.first.branches.first.professions.first.value;
  }

  void _add() {
    if (widget.values.contains(_pending)) return;
    widget.onChanged([...widget.values, _pending]);
  }

  void _remove(String value) {
    widget.onChanged(widget.values.where((v) => v != value).toList());
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (widget.values.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: widget.values.map((v) {
                return Chip(
                  label: Text(tradeCategories.labelFor(v)),
                  backgroundColor: AppColors.ink800,
                  labelStyle: const TextStyle(color: AppColors.gold400, fontSize: 12),
                  deleteIcon: const Icon(Icons.close, size: 16, color: AppColors.silver500),
                  onDeleted: () => _remove(v),
                );
              }).toList(),
            ),
          ),
        TradeCategoryPicker(
          value: _pending,
          allowedFieldLabels: widget.allowedFieldLabels,
          onChanged: (v) => setState(() => _pending = v),
        ),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton(onPressed: _add, child: Text(t('widgets.tradeCategory.addButton'))),
        ),
        const SizedBox(height: 14),
      ],
    );
  }
}