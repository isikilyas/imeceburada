import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';

const List<Map<String, int>> _reminderTimeOptions = [
  {'hour': 17, 'minute': 0},
  {'hour': 17, 'minute': 30},
  {'hour': 18, 'minute': 0},
];

class AttendanceReminderSettingsScreen extends StatefulWidget {
  const AttendanceReminderSettingsScreen({super.key});

  @override
  State<AttendanceReminderSettingsScreen> createState() => _AttendanceReminderSettingsScreenState();
}

class _AttendanceReminderSettingsScreenState extends State<AttendanceReminderSettingsScreen> {
  bool _isLoading = true;
  bool _isSaving = false;
  String? _error;
  bool _enabled = true;
  int _hour = 18;
  int _minute = 0;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/notifications/attendance-reminder-settings');
      final map = raw as Map<String, dynamic>;
      setState(() {
        _enabled = map['enabled'] as bool;
        _hour = map['hour'] as int;
        _minute = map['minute'] as int;
      });
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('attendance.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _updateSettings(Map<String, dynamic> body) async {
    setState(() => _isSaving = true);
    try {
      final raw = await context.read<AuthStore>().authorizedPatch(
            '/notifications/attendance-reminder-settings',
            body: body,
          );
      final map = raw as Map<String, dynamic>;
      setState(() {
        _enabled = map['enabled'] as bool;
        _hour = map['hour'] as int;
        _minute = map['minute'] as int;
      });
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } catch (_) {
      if (mounted) {
        final t = context.read<LocaleStore>().t;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('attendance.actionFailed'))));
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Scaffold(
      appBar: AppBar(title: Text(t('attendance.reminderSettingsTitle'))),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        activeThumbColor: AppColors.gold500,
                        title: Text(
                          t('attendance.reminderToggleLabel'),
                          style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text(
                          t('attendance.reminderToggleSubtitle'),
                          style: const TextStyle(color: AppColors.silver500, fontSize: 12.5),
                        ),
                        value: _enabled,
                        onChanged: _isSaving ? null : (value) => _updateSettings({'enabled': value}),
                      ),
                      const SizedBox(height: 24),
                      Text(
                        t('attendance.reminderTimeLabel'),
                        style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 10,
                        children: _reminderTimeOptions.map((option) {
                          final hour = option['hour']!;
                          final minute = option['minute']!;
                          final selected = _hour == hour && _minute == minute;
                          final label = '${hour.toString().padLeft(2, '0')}:${minute.toString().padLeft(2, '0')}';
                          return ChoiceChip(
                            label: Text(label),
                            selected: selected,
                            selectedColor: AppColors.gold500,
                            labelStyle: TextStyle(
                              color: selected ? AppColors.ink950 : AppColors.silver300,
                              fontWeight: FontWeight.w600,
                            ),
                            onSelected: _isSaving || !_enabled
                                ? null
                                : (_) => _updateSettings({'hour': hour, 'minute': minute}),
                          );
                        }).toList(),
                      ),
                    ],
                  ),
                ),
    );
  }
}
