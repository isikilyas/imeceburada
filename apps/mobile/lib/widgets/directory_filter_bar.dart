import 'package:flutter/material.dart';
import '../core/constants.dart';
import 'app_dropdown.dart';
import 'province_district_picker.dart';

/// Aday/taşeron dizin ekranlarında tekrarlanan branş + üyelik türü +
/// il/ilçe filtre bloğu.
class DirectoryFilterBar extends StatelessWidget {
  final String tradeCategory;
  final String accountCategory;
  final String city;
  final String district;
  final String tradeLabel;
  final String allTradesLabel;
  final String accountCategoryLabel;
  final String allAccountCategoriesLabel;
  final List<AccountCategoryOption> accountCategories;
  final ValueChanged<String> onTradeCategoryChanged;
  final ValueChanged<String> onAccountCategoryChanged;
  final ValueChanged<String> onCityChanged;
  final ValueChanged<String> onDistrictChanged;

  const DirectoryFilterBar({
    super.key,
    required this.tradeCategory,
    required this.accountCategory,
    required this.city,
    required this.district,
    required this.tradeLabel,
    required this.allTradesLabel,
    required this.accountCategoryLabel,
    required this.allAccountCategoriesLabel,
    required this.accountCategories,
    required this.onTradeCategoryChanged,
    required this.onAccountCategoryChanged,
    required this.onCityChanged,
    required this.onDistrictChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        AppDropdown(
          label: tradeLabel,
          value: tradeCategory,
          options: [Option('', allTradesLabel), ...tradeCategories],
          onChanged: onTradeCategoryChanged,
        ),
        AppDropdown(
          label: accountCategoryLabel,
          value: accountCategory,
          options: [
            Option('', allAccountCategoriesLabel),
            ...accountCategories.map((c) => Option(c.value, '${c.icon} ${c.label}')),
          ],
          onChanged: onAccountCategoryChanged,
        ),
        ProvinceDistrictPicker(
          city: city,
          district: district,
          allowEmptyCity: true,
          allowEmptyDistrict: true,
          onCityChanged: onCityChanged,
          onDistrictChanged: onDistrictChanged,
        ),
      ],
    );
  }
}
