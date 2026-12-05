using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Windows.Forms;

namespace Biel3DLauncher
{
    public class LauncherForm : Form
    {
        private readonly string rootDir;
        private readonly Label statusLabel;
        private readonly Button openButton;
        private readonly Button closeButton;
        private Process serverProcess;
        private string gameUrl = "http://localhost:3000";
        private bool browserOpened = false;

        public LauncherForm(string rootDir)
        {
            this.rootDir = rootDir;
            Text = "RPG Game (Biel 3D)";
            Size = new Size(380, 175);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(16, 22, 34);
            ForeColor = Color.White;

            var titleLabel = new Label
            {
                Text = "RPG Game (Biel 3D)",
                Font = new Font("Segoe UI", 12f, FontStyle.Bold),
                ForeColor = Color.FromArgb(110, 231, 183),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Location = new Point(16, 14),
                Size = new Size(332, 28)
            };

            statusLabel = new Label
            {
                Text = "Iniciando servidor do jogo...",
                Font = new Font("Segoe UI", 9.5f, FontStyle.Regular),
                ForeColor = Color.FromArgb(215, 224, 238),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Location = new Point(16, 48),
                Size = new Size(332, 30)
            };

            openButton = new Button
            {
                Text = "Abrir Jogo",
                Enabled = false,
                BackColor = Color.FromArgb(16, 185, 129),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                Location = new Point(36, 90),
                Size = new Size(140, 34)
            };
            openButton.FlatAppearance.BorderSize = 0;
            openButton.Click += (s, e) => OpenGameWindow();

            closeButton = new Button
            {
                Text = "Encerrar Jogo",
                BackColor = Color.FromArgb(51, 65, 85),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Regular),
                Location = new Point(188, 90),
                Size = new Size(140, 34)
            };
            closeButton.FlatAppearance.BorderSize = 0;
            closeButton.Click += (s, e) => Close();

            Controls.Add(titleLabel);
            Controls.Add(statusLabel);
            Controls.Add(openButton);
            Controls.Add(closeButton);

            Shown += (s, e) => StartLauncher();
            FormClosing += (s, e) => StopServer();
        }

        private bool IsNodeAvailable()
        {
            try
            {
                var psi = new ProcessStartInfo("cmd.exe", "/c where node")
                {
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true
                };
                using (var proc = Process.Start(psi))
                {
                    proc.WaitForExit(4000);
                    return proc.ExitCode == 0;
                }
            }
            catch
            {
                return false;
            }
        }

        private void StartLauncher()
        {
            if (!File.Exists(Path.Combine(rootDir, "server.ts")))
            {
                MessageBox.Show(
                    "Nao foi possivel localizar a pasta do jogo (server.ts) junto ao executavel.",
                    "RPG Game (Biel 3D)",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                Close();
                return;
            }

            if (!IsNodeAvailable())
            {
                var res = MessageBox.Show(
                    "O Node.js (LTS) e necessario para rodar o jogo no PC.\n\nDeseja abrir a pagina oficial para baixar o Node.js agora?",
                    "Node.js nao encontrado",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Information
                );
                if (res == DialogResult.Yes)
                {
                    Process.Start(new ProcessStartInfo("https://nodejs.org/") { UseShellExecute = true });
                }
                Close();
                return;
            }

            string tsxCli = Path.Combine(rootDir, "node_modules", "tsx", "dist", "cli.mjs");
            if (!File.Exists(tsxCli))
            {
                statusLabel.Text = "Instalando dependencias (primeira execucao)...";
                Application.DoEvents();
                try
                {
                    var installPsi = new ProcessStartInfo("cmd.exe", "/c npm install")
                    {
                        WorkingDirectory = rootDir,
                        UseShellExecute = true
                    };
                    using (var installProc = Process.Start(installPsi))
                    {
                        installProc.WaitForExit();
                        if (installProc.ExitCode != 0)
                        {
                            MessageBox.Show(
                                "Falha ao instalar as dependencias (npm install).",
                                "RPG Game (Biel 3D)",
                                MessageBoxButtons.OK,
                                MessageBoxIcon.Error
                            );
                            Close();
                            return;
                        }
                    }
                }
                catch (Exception ex)
                {
                    MessageBox.Show(
                        "Erro ao instalar dependencias: " + ex.Message,
                        "RPG Game (Biel 3D)",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    Close();
                    return;
                }
            }

            var psi = new ProcessStartInfo("node", "scripts\\pc-launcher.mjs --no-open")
            {
                WorkingDirectory = rootDir,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8
            };

            serverProcess = new Process { StartInfo = psi, EnableRaisingEvents = true };
            serverProcess.OutputDataReceived += (sender, args) =>
            {
                if (string.IsNullOrEmpty(args.Data)) return;
                if (args.Data.StartsWith("READY_URL="))
                {
                    gameUrl = args.Data.Substring("READY_URL=".Length).Trim();
                    BeginInvoke((Action)(() =>
                    {
                        statusLabel.Text = "Servidor ativo em " + gameUrl;
                        openButton.Enabled = true;
                        if (!browserOpened)
                        {
                            browserOpened = true;
                            OpenGameWindow();
                        }
                    }));
                }
            };
            serverProcess.Exited += (sender, args) =>
            {
                if (!IsDisposed)
                {
                    try
                    {
                        BeginInvoke((Action)(() =>
                        {
                            if (!IsDisposed)
                            {
                                statusLabel.Text = "Servidor encerrado.";
                                openButton.Enabled = false;
                            }
                        }));
                    }
                    catch { }
                }
            };

            try
            {
                serverProcess.Start();
                serverProcess.BeginOutputReadLine();
                serverProcess.BeginErrorReadLine();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Nao foi possivel iniciar o servidor: " + ex.Message,
                    "RPG Game (Biel 3D)",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                Close();
            }
        }

        private string FindAppBrowser()
        {
            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);

            string[] candidates = new[]
            {
                Path.Combine(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(localAppData, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(pf, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(pf86, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(localAppData, "Google", "Chrome", "Application", "chrome.exe")
            };

            foreach (string path in candidates)
            {
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }

        private void OpenGameWindow()
        {
            try
            {
                string browser = FindAppBrowser();
                if (!string.IsNullOrEmpty(browser))
                {
                    Process.Start(new ProcessStartInfo(browser, "--app=" + gameUrl + " --window-size=1280,780")
                    {
                        UseShellExecute = true
                    });
                }
                else
                {
                    Process.Start(new ProcessStartInfo(gameUrl) { UseShellExecute = true });
                }
            }
            catch
            {
                Process.Start(new ProcessStartInfo(gameUrl) { UseShellExecute = true });
            }
        }

        private void StopServer()
        {
            if (serverProcess == null) return;
            try
            {
                if (!serverProcess.HasExited)
                {
                    var killPsi = new ProcessStartInfo("taskkill", "/PID " + serverProcess.Id + " /T /F")
                    {
                        CreateNoWindow = true,
                        UseShellExecute = false
                    };
                    using (var kp = Process.Start(killPsi))
                    {
                        kp.WaitForExit(3000);
                    }
                }
            }
            catch { }
        }

        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            string exeDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
            Application.Run(new LauncherForm(exeDir));
        }
    }
}
